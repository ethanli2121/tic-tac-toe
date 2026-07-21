const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const {
  addToQueue,
  handleDisconnect,
  activeGames,
  playerRooms,
} = require('./matchmaking');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  // Client asks to be matched with an opponent.
  socket.on('find-game', () => {
    addToQueue(socket, io);
  });

  // Client submits a move for the given cell index.
  socket.on('make-move', ({ index } = {}) => {
    const roomId = playerRooms.get(socket.id);
    if (!roomId) {
      return;
    }

    const entry = activeGames.get(roomId);
    if (!entry) {
      return;
    }

    const { game, players } = entry;

    // Only the player whose turn it is may move.
    const symbol = players[socket.id];
    if (symbol !== game.turn) {
      return;
    }

    const result = game.makeMove(index);
    if (!result.valid) {
      return;
    }

    io.to(roomId).emit('move-made', {
      index,
      symbol: result.symbol,
      board: result.board,
      turn: game.turn,
    });

    if (result.winner || result.isDraw) {
      io.to(roomId).emit('game-over', {
        winner: result.winner,
        isDraw: result.isDraw,
        board: result.board,
      });
      // Game is finished — release the room and tracking for both players.
      for (const playerId of Object.keys(players)) {
        playerRooms.delete(playerId);
      }
      activeGames.delete(roomId);
      // Drop both sockets from the socket.io room so memberships don't linger.
      io.socketsLeave(roomId);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    handleDisconnect(socket, io);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});

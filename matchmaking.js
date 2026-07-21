const TicTacToeGame = require('./game');

// Sockets waiting to be paired with an opponent.
const waitingQueue = [];

// Active games keyed by room ID: roomId -> { game, players }
// `players` maps a socket id to its assigned symbol ('X' or 'O').
const activeGames = new Map();

// Reverse lookup so we can find a socket's room on disconnect: socketId -> roomId
const playerRooms = new Map();

// Monotonic counter guarantees room IDs are unique for the life of the process.
let roomCounter = 0;

function createRoomId() {
  roomCounter += 1;
  return `room-${roomCounter}`;
}

// Pair the waiting player with the new one (or queue the new one if nobody waits).
function addToQueue(socket, io) {
  // A socket already in an active game must not be re-queued: doing so would
  // orphan its current game (memory leak) and leave it in a stale socket.io
  // room, delivering moves from an abandoned game.
  if (playerRooms.has(socket.id)) {
    return;
  }

  // Don't queue the same socket twice.
  if (waitingQueue.includes(socket)) {
    return;
  }

  // Drop any stale/disconnected sockets left at the front of the queue.
  while (waitingQueue.length > 0 && !waitingQueue[0].connected) {
    waitingQueue.shift();
  }

  if (waitingQueue.length === 0) {
    waitingQueue.push(socket);
    socket.emit('waiting');
    return;
  }

  const opponent = waitingQueue.shift();
  const roomId = createRoomId();
  const game = new TicTacToeGame();

  // Randomly assign symbols so neither player always goes first.
  const opponentIsX = Math.random() < 0.5;
  const opponentSymbol = opponentIsX ? 'X' : 'O';
  const socketSymbol = opponentIsX ? 'O' : 'X';

  const players = {
    [opponent.id]: opponentSymbol,
    [socket.id]: socketSymbol,
  };

  activeGames.set(roomId, { game, players });
  playerRooms.set(opponent.id, roomId);
  playerRooms.set(socket.id, roomId);

  opponent.join(roomId);
  socket.join(roomId);

  opponent.emit('game-start', { symbol: opponentSymbol, roomId });
  socket.emit('game-start', { symbol: socketSymbol, roomId });
}

// Remove a socket from the waiting queue (e.g. it disconnected before pairing).
function removeFromQueue(socket) {
  const index = waitingQueue.indexOf(socket);
  if (index !== -1) {
    waitingQueue.splice(index, 1);
  }
}

// Handle a disconnect: pull from the queue if waiting, otherwise tear down the game.
function handleDisconnect(socket, io) {
  removeFromQueue(socket);

  const roomId = playerRooms.get(socket.id);
  if (!roomId) {
    return;
  }

  const entry = activeGames.get(roomId);

  // Notify anyone else still in the room that their opponent left.
  socket.to(roomId).emit('opponent-left', { roomId });

  // Clean up per-socket room tracking for everyone in this game.
  if (entry) {
    for (const playerId of Object.keys(entry.players)) {
      playerRooms.delete(playerId);
    }
  } else {
    playerRooms.delete(socket.id);
  }

  activeGames.delete(roomId);

  // Evict any remaining sockets from the socket.io room so memberships don't
  // linger on long-lived connections across many games.
  io.socketsLeave(roomId);
}

module.exports = {
  addToQueue,
  removeFromQueue,
  handleDisconnect,
  // Exposed for use by move handlers / tests.
  activeGames,
  playerRooms,
};

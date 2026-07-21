// Socket.io auto-connects to the host that served this page.
const socket = io();

const findGameButton = document.getElementById('find-game');
const playAgainButton = document.getElementById('play-again');
const statusEl = document.getElementById('status');
const cells = Array.from(document.querySelectorAll('.cell'));

// The eight winning lines, mirrored from the server's game logic. Used to
// highlight the winning cells locally since 'game-over' doesn't send them.
const WINNING_LANES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

// Per-game client state.
let mySymbol = null;
let roomId = null;
let myTurn = false;
let gameActive = false;

function setStatus(text) {
  statusEl.textContent = text;
  // Plain status messages carry no turn colour or pulse.
  statusEl.classList.remove('turn-x', 'turn-o', 'pulsing');
}

// Reflect whose turn it is in both the status line and the board's clickability.
function updateTurnStatus(turn) {
  myTurn = gameActive && turn === mySymbol;
  if (!gameActive) {
    return;
  }
  statusEl.textContent = myTurn ? `Your turn: (${turn})` : `Opponent's turn: (${turn})`;
  // Colour the status to match the active symbol and pulse while it's live.
  statusEl.classList.remove('turn-x', 'turn-o');
  statusEl.classList.add(turn === 'X' ? 'turn-x' : 'turn-o', 'pulsing');
}

// Toggle the Find Game button's loading state: disabled + spinner while true.
function setSearching(searching) {
  findGameButton.disabled = searching;
  findGameButton.classList.toggle('searching', searching);
  const label = findGameButton.querySelector('.label');
  if (label) {
    label.textContent = searching ? 'Searching…' : 'Find Game';
  }
}

// Draw a single symbol into a cell.
function fillCell(index, symbol) {
  const cell = cells[index];
  cell.textContent = symbol;
  cell.classList.add(symbol.toLowerCase());
}

// Clear the board and all per-cell styling back to a fresh state.
function resetBoard() {
  for (const cell of cells) {
    cell.textContent = '';
    cell.classList.remove('x', 'o', 'win');
  }
}

// Find the winning lane for a symbol on the given board (or null if none).
function findWinningLane(board, symbol) {
  return (
    WINNING_LANES.find(
      ([a, b, c]) => board[a] === symbol && board[b] === symbol && board[c] === symbol
    ) || null
  );
}

findGameButton.addEventListener('click', () => {
  socket.emit('find-game');
  setStatus('Searching for opponent...');
  setSearching(true);
});

playAgainButton.addEventListener('click', () => {
  resetBoard();
  playAgainButton.hidden = true;
  findGameButton.hidden = false;
  socket.emit('find-game');
  setStatus('Searching for opponent...');
  setSearching(true);
});

cells.forEach((cell) => {
  cell.addEventListener('click', () => {
    const index = Number(cell.dataset.index);

    // Only act on our turn, while a game is live, and on an empty cell.
    if (!gameActive || !myTurn || cell.textContent !== '') {
      return;
    }

    socket.emit('make-move', { index, roomId });
  });
});

socket.on('waiting', () => {
  setStatus('Waiting for another player...');
});

socket.on('game-start', (data) => {
  mySymbol = data.symbol;
  roomId = data.roomId;
  gameActive = true;
  resetBoard();
  setSearching(false);
  findGameButton.hidden = true;
  playAgainButton.hidden = true;
  // X always moves first.
  updateTurnStatus('X');
});

socket.on('move-made', ({ index, symbol, board, turn }) => {
  fillCell(index, symbol);
  // Reconcile against the server's authoritative board so a missed frame
  // can't leave the client permanently out of sync.
  if (Array.isArray(board)) {
    board.forEach((cellSymbol, i) => {
      if (cellSymbol && cells[i].textContent !== cellSymbol) {
        fillCell(i, cellSymbol);
      }
    });
  }
  updateTurnStatus(turn);
});

socket.on('game-over', ({ winner, isDraw, board }) => {
  gameActive = false;
  myTurn = false;

  if (isDraw) {
    setStatus("It's a draw!");
  } else {
    const won = winner === mySymbol;
    setStatus(won ? 'You win!' : 'You lose!');

    const lane = findWinningLane(board, winner);
    if (lane) {
      for (const i of lane) {
        cells[i].classList.add('win');
      }
    }
  }

  playAgainButton.hidden = false;
});

socket.on('opponent-left', () => {
  gameActive = false;
  myTurn = false;
  setStatus('Opponent disconnected');
  playAgainButton.hidden = false;
});

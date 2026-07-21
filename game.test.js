const assert = require('assert');
const TicTacToeGame = require('./game');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.log(`  ✗ ${name}`);
    console.log(`    ${err.message}`);
  }
}

// Helper: play a sequence of moves in order.
function play(game, moves) {
  return moves.map((cell) => game.makeMove(cell));
}

console.log('Initialization');
test('board starts as 9 nulls', () => {
  const game = new TicTacToeGame();
  assert.deepStrictEqual(game.getState().board, Array(9).fill(null));
});

test('X goes first', () => {
  const game = new TicTacToeGame();
  assert.strictEqual(game.getState().turn, 'X');
});

console.log('Turn handling');
test('turn alternates X -> O -> X', () => {
  const game = new TicTacToeGame();
  game.makeMove(0);
  assert.strictEqual(game.getState().turn, 'O');
  game.makeMove(1);
  assert.strictEqual(game.getState().turn, 'X');
});

test('makeMove returns the symbol that was placed', () => {
  const game = new TicTacToeGame();
  assert.strictEqual(game.makeMove(4).symbol, 'X');
  assert.strictEqual(game.makeMove(0).symbol, 'O');
});

console.log('Invalid moves');
test('rejects cell index out of range', () => {
  const game = new TicTacToeGame();
  assert.strictEqual(game.makeMove(9).valid, false);
  assert.strictEqual(game.makeMove(-1).valid, false);
});

test('rejects non-integer index', () => {
  const game = new TicTacToeGame();
  assert.strictEqual(game.makeMove(1.5).valid, false);
  assert.strictEqual(game.makeMove('0').valid, false);
});

test('rejects a move on an occupied cell', () => {
  const game = new TicTacToeGame();
  game.makeMove(0);
  const result = game.makeMove(0);
  assert.strictEqual(result.valid, false);
  assert.strictEqual(result.symbol, null);
});

test('invalid move does not change turn or board', () => {
  const game = new TicTacToeGame();
  game.makeMove(0); // X, now O's turn
  const before = game.getState();
  game.makeMove(0); // invalid
  assert.deepStrictEqual(game.getState(), before);
});

console.log('Winning');
test('detects a row win', () => {
  const game = new TicTacToeGame();
  // X: 0,1,2  O: 3,4
  const results = play(game, [0, 3, 1, 4, 2]);
  assert.strictEqual(results[4].winner, 'X');
  assert.strictEqual(results[4].isDraw, false);
});

test('detects a column win', () => {
  const game = new TicTacToeGame();
  // X: 0,3,6  O: 1,2
  const results = play(game, [0, 1, 3, 2, 6]);
  assert.strictEqual(results[4].winner, 'X');
});

test('detects a diagonal win', () => {
  const game = new TicTacToeGame();
  // X: 0,4,8  O: 1,2
  const results = play(game, [0, 1, 4, 2, 8]);
  assert.strictEqual(results[4].winner, 'X');
});

test('detects an anti-diagonal win for O', () => {
  const game = new TicTacToeGame();
  // X: 0,1,3  O: 2,4,6
  const results = play(game, [0, 2, 1, 4, 3, 6]);
  assert.strictEqual(results[5].winner, 'O');
});

test('no moves accepted after a win', () => {
  const game = new TicTacToeGame();
  play(game, [0, 3, 1, 4, 2]); // X wins
  const result = game.makeMove(5);
  assert.strictEqual(result.valid, false);
  assert.strictEqual(result.winner, 'X');
});

console.log('Draw');
test('detects a full-board draw', () => {
  const game = new TicTacToeGame();
  // X O X
  // X O O
  // O X X  -> no winner
  const results = play(game, [0, 1, 2, 4, 3, 5, 7, 6, 8]);
  const last = results[8];
  assert.strictEqual(last.winner, null);
  assert.strictEqual(last.isDraw, true);
});

console.log('State isolation');
test('getState board is a copy', () => {
  const game = new TicTacToeGame();
  const state = game.getState();
  state.board[0] = 'X';
  assert.strictEqual(game.getState().board[0], null);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

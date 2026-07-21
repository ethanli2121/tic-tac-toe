const WINNING_LANES = [
  [0, 1, 2], // top row
  [3, 4, 5], // middle row
  [6, 7, 8], // bottom row
  [0, 3, 6], // left column
  [1, 4, 7], // middle column
  [2, 5, 8], // right column
  [0, 4, 8], // main diagonal
  [2, 4, 6], // anti-diagonal
];

class TicTacToeGame {
  constructor() {
    this.board = Array(9).fill(null);
    this.turn = 'X'; // X always goes first
    this.winner = null;
    this.isDraw = false;
  }

  getState() {
    return { board: [...this.board], turn: this.turn };
  }

  makeMove(cellIndex) {
    const symbol = this.turn;

    // Validate: game not already over, cell in range, cell empty
    const inRange = Number.isInteger(cellIndex) && cellIndex >= 0 && cellIndex <= 8;
    if (this.winner || this.isDraw || !inRange || this.board[cellIndex] !== null) {
      return {
        valid: false,
        symbol: null,
        winner: this.winner,
        isDraw: this.isDraw,
        board: [...this.board],
      };
    }

    // Place the symbol
    this.board[cellIndex] = symbol;

    // Check for win or draw
    this.winner = this.checkWinner();
    this.isDraw = !this.winner && this.board.every((cell) => cell !== null);

    // Advance turn only if the game continues
    if (!this.winner && !this.isDraw) {
      this.turn = this.turn === 'X' ? 'O' : 'X';
    }

    return {
      valid: true,
      symbol,
      winner: this.winner,
      isDraw: this.isDraw,
      board: [...this.board],
    };
  }

  checkWinner() {
    for (const [a, b, c] of WINNING_LANES) {
      if (this.board[a] && this.board[a] === this.board[b] && this.board[a] === this.board[c]) {
        return this.board[a];
      }
    }
    return null;
  }
}

module.exports = TicTacToeGame;

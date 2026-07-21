# Tic-Tac-Toe

A real-time, two-player tic-tac-toe game played in the browser over WebSockets.

## How to Play

1. **Find a game.** Open the app and click *Find Game*. You'll be matched with the next available player (or wait in a queue until one shows up).
2. **Take turns.** Once matched, you're randomly assigned **X** or **O**. X moves first. Click an empty cell on your turn to place your mark — the board updates instantly for both players.
3. **Win or draw.** Get three of your marks in a row (horizontal, vertical, or diagonal) to win. If all nine cells fill with no winner, it's a draw. If your opponent disconnects, you're notified and the game ends.

## Tech Stack

- **Node.js** — server runtime
- **Express** — serves the static client
- **Socket.io** — real-time WebSocket communication and rooms
- **Vanilla HTML/CSS/JS** — the client, no frameworks

## Run Locally

```bash
# 1. Clone the repo
git clone <your-repo-url>
cd tic-tac-toe

# 2. Install dependencies
npm install

# 3. Start the server
node server.js
```

Then open **http://localhost:3000** in your browser. To play a full game, open a second tab (or share the URL) so a second player can join.

## How It Works

The server (`server.js`) serves the static client from `public/` and manages all game state — clients never trust each other, they just render what the server sends.

- **Matchmaking** (`matchmaking.js`) keeps a waiting queue. When two players are ready, it creates a Socket.io room, spins up a game instance, and randomly assigns symbols.
- **Game logic** (`game.js`) is a self-contained `TicTacToeGame` class that validates moves and detects wins/draws. The server is the single source of truth: it rejects out-of-turn or illegal moves.
- **Communication** is event-based over WebSockets. Clients emit `find-game` and `make-move`; the server broadcasts `game-start`, `move-made`, `game-over`, and `opponent-left` to everyone in the room. When a game ends or a player leaves, the room and its state are cleaned up.

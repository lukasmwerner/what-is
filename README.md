# What Is...?

A trivia game show web app inspired by the popular TV quiz show. A host uploads a spreadsheet of clues, shares a join link with teams, and runs the game with a live buzzer system.

## Features

- **Spreadsheet import** — Upload `.xlsx` or `.csv` files with clues for rounds 1, 2, and final
- **Multi-screen host** — Host console with controls + separate presenter display window for the audience
- **Live buzzer** — Teams buzz in from their phones/laptops in real time via WebSockets
- **Daily doubles & final round** — Full game flow with wagers and scoring
- **Auto-cleanup** — Games older than 24 hours are automatically deleted

## Tech Stack

- **Frontend**: SvelteKit (Svelte 5) with TypeScript
- **Backend**: SvelteKit server routes + Socket.io for WebSockets
- **Database**: SQLite via better-sqlite3
- **Spreadsheet parsing**: xlsx (SheetJS)
- **Styling**: Tailwind CSS v4

## Getting Started

```sh
npm install
npm run dev
```

1. Open `http://localhost:5173` and upload a spreadsheet
2. Share the player link with teams (they enter a team name and get a buzzer)
3. Click **Open Display** to launch the audience-facing board on a second screen
4. Select clues, enable buzzing, and score answers from the host console

## Spreadsheet Format

CSV or XLSX with these columns:

| Column | Description |
|--------|-------------|
| `d` or `round` | `1`, `2`, or `final` |
| `cat` | Category name |
| `val` | Point value (200/400/600/800/1000 for round 1; doubled for round 2) |
| `q` | Clue text |
| `a` | Answer |
| `dd` | `TRUE` for daily doubles (optional) |
| `type` | `TEXT`, `IMAGE`, `AUDIO`, or `VIDEO` (optional, defaults to `TEXT`) |
| `answerType` | Same as `type` but for the answer (optional) |

Rounds 1 and 2 need exactly 6 categories with 5 clues each. Final round needs 1 category with 1 clue.

## Production / Docker

```sh
# Build and run with Docker
docker build -t what-is-game .
docker run -p 3000:3000 -v what-is-game-db:/app/db what-is-game
```

The `-v` flag persists the SQLite database across container restarts.

The production setup uses a custom `server.js` that creates an HTTP server with Socket.io attached, then serves the SvelteKit app via `@sveltejs/adapter-node`.

## Security

- Host actions are protected by a secret token generated when the game is created
- The host secret is passed via URL query parameter (`?secret=xxx`) — only the game creator gets this link
- Players can only buzz with their own team ID
- All game-mutating events (select clue, score answers, etc.) require verified host privileges
- Event payloads don't include `gameId` — it's derived server-side from the authenticated socket session

## Commands

- `npm run dev` — Start development server
- `npm run build` — Build for production
- `npm run check` — Run svelte-check

# What-Is-Game

A trivia game show web app inspired by the popular TV quiz show.

## Tech Stack
- **Frontend**: SvelteKit (Svelte 5) with TypeScript
- **Backend**: SvelteKit server routes + Socket.io for WebSockets
- **Database**: SQLite via better-sqlite3 (lazy-initialized)
- **Spreadsheet parsing**: xlsx (SheetJS)
- **Styling**: Tailwind CSS v4 with `@tailwindcss/vite` plugin

## Commands
- `npm run dev` — Start development server
- `npm run build` — Build for production (uses `@sveltejs/adapter-node`)
- `npm run check` — Run svelte-check
- `docker build -t what-is-game .` — Build Docker image
- `docker run -p 3000:3000 -v what-is-game-db:/app/db what-is-game` — Run container

## Project Structure
- `src/lib/server/db.ts` — SQLite setup & queries (lazy init, auto-migration)
- `src/lib/server/game.ts` — In-memory game state management + auto-cleanup
- `src/lib/server/websocket.ts` — Socket.io server with host auth and event handlers
- `src/lib/components/` — Svelte components (Board, ClueDisplay, Scoreboard, Buzzer, FileUpload)
- `src/lib/stores/game.svelte.ts` — Client-side reactive state store (must be `.svelte.ts` for runes)
- `src/lib/types.ts` — Shared TypeScript types
- `src/routes/` — SvelteKit routes (landing, host console, presenter display, player view)
- `src/routes/api/games/+server.ts` — POST endpoint for game creation from spreadsheet
- `server.js` — Custom production entry (HTTP server + Socket.io + SvelteKit handler)
- `db/` — SQLite database files (gitignored)

## Key Conventions
- Use Svelte 5 runes (`$state`, `$derived`, `$effect`, `$props`)
- Files using `$state` outside `.svelte` components must use `.svelte.ts` extension
- Server-only imports use `$lib/server/` path
- WebSocket events are the primary communication channel during gameplay
- Scores are persisted to SQLite; transient game state lives in memory
- Host actions require a `host_secret` verified on socket join — players cannot emit host events
- Event payloads omit `gameId`; it's derived from `socket.data` set during authenticated join
- DB is lazy-initialized (not at module load) to avoid build-time crashes
- Games auto-delete from DB after 24 hours; in-memory state evicts after 2 hours of inactivity
- Google Fonts loaded via `<link>` tags in `app.html` (not CSS `@import`) due to Tailwind v4 ordering
- `globalThis.__socketServer` / `__socketIO` used to pass server references between entry points

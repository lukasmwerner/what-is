# What-Is-Game

A trivia game show web app inspired by the popular TV quiz show.

## Tech Stack
- **Frontend**: SvelteKit (Svelte 5) with TypeScript
- **Backend**: SvelteKit server routes + Socket.io for WebSockets
- **Database**: SQLite via better-sqlite3
- **Spreadsheet parsing**: xlsx (SheetJS)
- **Styling**: Tailwind CSS

## Commands
- `npm run dev` — Start development server
- `npm run build` — Build for production
- `npm run check` — Run svelte-check

## Project Structure
- `src/lib/server/` — Server-only code (db, game logic, websocket)
- `src/lib/components/` — Svelte components
- `src/lib/stores/` — Client-side state stores
- `src/lib/types.ts` — Shared TypeScript types
- `src/routes/` — SvelteKit routes
- `db/` — SQLite database files (gitignored)

## Key Conventions
- Use Svelte 5 runes (`$state`, `$derived`, `$effect`, `$props`)
- Server-only imports use `$lib/server/` path
- WebSocket events are the primary communication channel during gameplay
- Scores are persisted to SQLite; transient game state lives in memory

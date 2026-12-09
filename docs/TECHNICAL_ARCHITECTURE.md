# ODDVERSE — Technical Architecture

## Stack
- Frontend game engine: Phaser 3 (2D top-down)
- Language: TypeScript
- Frontend UI: React (menus, lobby, settings, non-game interfaces) — introduced where useful
- Backend: Node.js + TypeScript
- Multiplayer framework: Colyseus (server-authoritative rooms over WebSockets)
- Database: PostgreSQL (only if persistent accounts/progression needed; not for MVP)
- Initial storage: in-memory match state (MVP)

## Directory structure
- `client/` — Phaser game + UI (Vite dev server)
- `server/` — Colyseus rooms + game systems (tsx dev)
- `shared/` — shared types, constants, schemas, game data
- `docs/` — design and technical documentation
- `tests/` — unit, integration, multiplayer, performance tests

## Communication flow
Client input -> WebSocket message -> Colyseus room -> server validation -> state update -> broadcast -> client rendering/interpolation.

## Server authority
Server controls: positions, health, damage, combat outcomes, enemy states, loot, inventory, cooldowns, phase transitions, eliminations, match results.
Client: input, display, rendering, UI, local prediction.

## Deployment notes
- GitHub Pages is NOT suitable for a persistent authoritative WebSocket server.
- Frontend can deploy to static hosting; backend needs an always-on Node host with WebSocket support.
- Free tiers may sleep or limit WebSocket/concurrency; document when a paid host is needed.

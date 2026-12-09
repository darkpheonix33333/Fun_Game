# ODDVERSE

Normal people. Extraordinary problems.

A browser-based multiplayer PvPvE adventure game (up to 10 players) in three connected phases:
1. Phase 1 — The Unusual World (PvE exploration, combat, progression, mixed cooperation/competition)
2. Phase 2 — The Final Race (race to a destination while surviving hazards and opponents)
3. Phase 3 — The Final Showdown (last surviving qualified player wins)

## Stack
- Client: Phaser 3 + TypeScript + Vite, colyseus.js
- Server: Node.js + TypeScript + Colyseus (authoritative rooms over WebSockets)
- Shared: types, constants, game data

## Run locally
```
# Terminal A — server
cd server
npm install
npm run dev   # tsx watch src/index.ts  (port 2567)

# Terminal B — client
cd client
npm install
npm run dev   # vite --host
```
Open `http://localhost:5173` on two browser tabs/windows to test multiplayer locally.

## Project status
See `PROGRESS.md` and `docs/`.

- Milestone 1 (playable environment): partially done — menu, map, movement, wall collision, camera, keyboard + drag joystick
- Next: Milestone 2 (Colyseus multiplayer rooms, room codes, lobby, QR join)


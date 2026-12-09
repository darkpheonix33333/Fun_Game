# ODDVERSE — Implementation Plan

## Project status (as of this session)
- Repository at `d:\Game` with existing partial Milestone 1.
- Client: Phaser 3 + TypeScript + Vite + colyseus.js (menu, map, movement, collision, camera, joystick).
- Server: Node.js + TypeScript + Colyseus (authoritative room, max 10, movement broadcast).
- Shared: map data (WORLD, SPAWN, WALLS).
- Git initialized, first commit created.
- Docs created: GAME_DESIGN, GAME_MECHANICS, TECHNICAL_ARCHITECTURE, DEVELOPMENT_ROADMAP, TESTING_STRATEGY.

## Build order (files to create, in priority)
1. `shared/src/types/index.ts` — shared TypeScript types (player, enemy, loot, message, room state)
2. `shared/src/constants/index.ts` — shared gameplay constants (speeds, cooldowns, damage, attributes)
3. `server/src/index.ts` — server entry point (Colyseus server, define "odd" room, listen port)
4. `server/src/rooms/OddRoom.ts` — authoritative match room (state machine, phases, players, enemies, loot, combat, transitions)
5. `client/src/scenes/MenuScene.ts` — main menu, create/join room
6. `client/src/scenes/LobbyScene.ts` — lobby with player list + ready
7. `client/src/scenes/WorldScene.ts` — Phase 1 gameplay (movement, combat, loot, HUD, camera)
8. `client/src/scenes/RaceScene.ts` — Phase 2 race (destination, hazards, navigation)
9. `client/src/scenes/ArenaScene.ts` — Phase 3 final showdown (PvP, elimination, winner)
10. `client/src/ui/HUD.ts` — in-game HUD (health, abilities, phase, timer)
11. `client/src/input/TouchControls.ts` — virtual joystick + buttons
12. `client/src/network/Client.ts` — Colyseus client wrapper + message handling
13. `client/src/main.ts` — Phaser boot + scene router

## Current focus
Write `shared/` types/constants, `server/` room system, then `client/` scenes. All testing deferred until files are written.

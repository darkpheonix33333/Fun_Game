# ODDVERSE — Testing Strategy

## Test categories
- Unit: character scoring, attribute allocation/limits, damage calculations, cooldowns, phase transitions.
- Integration: room creation/join, max players, state sync, loot collection, ability activation.
- Multiplayer: 10 simultaneous clients, movement sync, disconnect/reconnect, phase sync.
- Mobile: touch controls, frame rate, layout on small screens.
- Performance: server tick rate, message frequency/size, client FPS, memory.

## Status markers
Each test result is recorded as: Implemented / Tested successfully / Partially tested / Not tested / Known limitation.
No test is claimed as passed unless actually run.

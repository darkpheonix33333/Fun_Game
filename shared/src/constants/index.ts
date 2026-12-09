// Shared gameplay constants.
// All balance values live here so they can be tuned in one place.

export const WORLD = { width: 1600, height: 1200 };
export const SPAWN = { x: 200, y: 200 };

export const MAX_PLAYERS = 10;
export const TICK_MS = 50; // server simulation tick
export const PLAYER_SPEED = 220;
export const PLAYER_RADIUS = 18;

// Combat
export const BASE_ATTACK_DAMAGE = 20;
export const BASE_ATTACK_RANGE = 60;
export const BASE_ATTACK_COOLDOWN_MS = 800;
export const KNOCKBACK_STRENGTH = 120;

// Attributes
export const ATTRIBUTE_MIN = 1;
export const ATTRIBUTE_MAX = 10;
export const STARTING_ATTRIBUTE_POINTS = 6;
export const HP_PER_VITALITY = 25;

// Phases (approximate durations in ms)
export const PHASE1_DURATION_MS = 180000; // 3 minutes
export const PHASE_TRANSITION_DURATION_MS = 10000;
export const PHASE2_DURATION_MS = 120000; // 2 minutes
export const PHASE3_TIME_LIMIT_MS = 180000;

// Enemy types
export const ENEMY_TYPES: Record<string, {
  hp: number; damage: number; speed: number; range: number;
  detection: number; cooldown: number; loot: string[];
}> = {
  basic:   { hp: 40,  damage: 10, speed: 90,  range: 25, detection: 220, cooldown: 1200, loot: ['health'] },
  fast:    { hp: 25,  damage: 8,  speed: 160, range: 20, detection: 260, cooldown: 900,  loot: ['boost'] },
  heavy:   { hp: 120, damage: 20, speed: 50,  range: 35, detection: 200, cooldown: 1600, loot: ['weapon'] },
  ranged:  { hp: 35,  damage: 12, speed: 70,  range: 180, detection: 300, cooldown: 1400, loot: ['material'] },
  special: { hp: 60,  damage: 15, speed: 100, range: 40, detection: 240, cooldown: 1100, loot: ['ability'] },
  elite:   { hp: 200, damage: 30, speed: 80,  range: 30, detection: 280, cooldown: 1000, loot: ['rare'] },
};

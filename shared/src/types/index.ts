// Shared types used by both client and server.
// Keeping these in one place prevents drift between the two sides.

export type Vec2 = { x: number; y: number };

// ---- Attributes ----
export type Attributes = {
  strength: number;
  agility: number;
  vitality: number;
  intelligence: number;
  perception: number;
  charisma: number;
};

// ---- Player (match state, server-authoritative) ----
export type PlayerState = {
  sessionId: string;
  name: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  hp: number;
  maxHp: number;
  attributes: Attributes;
  level: number;
  xp: number;
  weapon: string;
  abilityCooldowns: Record<string, number>; // abilityId -> ms remaining
  alive: boolean;
  qualified: boolean; // qualified for Phase 3
  spectating: boolean;
};

// ---- Enemy ----
export type EnemyState = {
  id: string;
  type: 'basic' | 'fast' | 'heavy' | 'ranged' | 'special' | 'elite';
  x: number;
  y: number;
  dx: number;
  dy: number;
  hp: number;
  maxHp: number;
  behavior: 'idle' | 'chase' | 'attack' | 'flee';
  lootTable: string[];
};

// ---- Loot ----
export type LootState = {
  id: string;
  type: 'health' | 'boost' | 'weapon' | 'equipment' | 'material' | 'ability' | 'rare';
  x: number;
  y: number;
  collected: boolean;
};

// ---- Projectile (for ranged attacks) ----
export type ProjectileState = {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  damage: number;
  range: number;
  travelled: number;
};

// ---- Room state broadcast to clients ----
export type RoomState = {
  phase: 'lobby' | 'countdown' | 'phase1' | 'phaseTransition' | 'phase2' | 'phase3' | 'matchComplete';
  phaseTimer: number;
  players: Record<string, PlayerState>;
  enemies: Record<string, EnemyState>;
  loot: Record<string, LootState>;
  projectiles: Record<string, ProjectileState>;
  winner: string | null;
  destination: Vec2 | null;
};

// ---- Client -> Server messages ----
export type ClientMessage =
  | { type: 'move'; x: number; y: number }
  | { type: 'attack' }
  | { type: 'ability'; abilityId: string }
  | { type: 'interact'; targetId: string }
  | { type: 'ready'; ready: boolean };

// ---- Server -> Client messages ----
export type ServerMessage =
  | { type: 'state'; state: RoomState }
  | { type: 'joined'; sessionId: string; player: PlayerState }
  | { type: 'left'; sessionId: string }
  | { type: 'error'; message: string }
  | { type: 'phaseChanged'; phase: RoomState['phase'] }
  | { type: 'matchOver'; winner: string | null };

import { Room, Client } from "colyseus";
import { Schema, type, MapSchema } from "@colyseus/schema";
import {
  WORLD, SPAWN, MAX_PLAYERS, TICK_MS, PLAYER_SPEED, PLAYER_RADIUS,
  BASE_ATTACK_DAMAGE, BASE_ATTACK_RANGE, BASE_ATTACK_COOLDOWN_MS,
  KNOCKBACK_STRENGTH, ATTRIBUTE_MIN, ATTRIBUTE_MAX, STARTING_ATTRIBUTE_POINTS,
  HP_PER_VITALITY, PHASE1_DURATION_MS, PHASE_TRANSITION_DURATION_MS,
  PHASE2_DURATION_MS, PHASE3_TIME_LIMIT_MS, ENEMY_TYPES,
} from "../../../shared/src/constants";
import {
  PlayerState, EnemyState, LootState, ProjectileState, RoomState,
  ClientMessage, ServerMessage, Attributes, Vec2,
} from "../../../shared/src/types";

class Vec2Schema extends Schema {
  @type("number") x = 0;
  @type("number") y = 0;
}
class AttributesSchema extends Schema {
  @type("number") strength = 1;
  @type("number") agility = 1;
  @type("number") vitality = 1;
  @type("number") intelligence = 1;
  @type("number") perception = 1;
  @type("number") charisma = 1;
}
class PlayerStateSchema extends Schema {
  @type("string") sessionId = "";
  @type("string") name = "Stranger";
  @type("number") x = 0;
  @type("number") y = 0;
  @type("number") dx = 0;
  @type("number") dy = 0;
  @type("number") hp = 100;
  @type("number") maxHp = 100;
  @type(AttributesSchema) attributes = new AttributesSchema();
  @type("number") level = 1;
  @type("number") xp = 0;
  @type("string") weapon = "fist";
  @type({ map: "number" }) abilityCooldowns = new MapSchema<number>();
  @type("boolean") alive = true;
  @type("boolean") qualified = false;
  @type("boolean") spectating = false;
}
class EnemyStateSchema extends Schema {
  @type("string") id = "";
  @type("string") type = "basic";
  @type("number") x = 0;
  @type("number") y = 0;
  @type("number") dx = 0;
  @type("number") dy = 0;
  @type("number") hp = 1;
  @type("number") maxHp = 1;
  @type("string") behavior = "idle";
}
class LootStateSchema extends Schema {
  @type("string") id = "";
  @type("string") type = "health";
  @type("number") x = 0;
  @type("number") y = 0;
  @type("boolean") collected = false;
}
class ProjectileStateSchema extends Schema {
  @type("string") id = "";
  @type("string") ownerId = "";
  @type("number") x = 0;
  @type("number") y = 0;
  @type("number") dx = 0;
  @type("number") dy = 0;
  @type("number") damage = 0;
  @type("number") range = 0;
  @type("number") travelled = 0;
}
class RoomStateSchema extends Schema {
  @type("string") phase = "lobby";
  @type("number") phaseTimer = 0;
  @type({ map: PlayerStateSchema }) players = new MapSchema<PlayerStateSchema>();
  @type({ map: EnemyStateSchema }) enemies = new MapSchema<EnemyStateSchema>();
  @type({ map: LootStateSchema }) loot = new MapSchema<LootStateSchema>();
  @type({ map: ProjectileStateSchema }) projectiles = new MapSchema<ProjectileStateSchema>();
  @type("string") winner = "";
  @type(Vec2Schema) destination = new Vec2Schema();
  @type("boolean") destinationActive = false;
}

const WALLS: [number, number, number, number][] = [
  [400, 250, 80, 400], [800, 150, 400, 60], [700, 600, 300, 80],
  [1200, 450, 80, 450], [300, 900, 500, 60],
];
function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
function blocked(x: number, y: number, radius = PLAYER_RADIUS) {
  if (x < radius || y < radius || x > WORLD.width - radius || y > WORLD.height - radius) return true;
  return WALLS.some(([wx, wy, w, h]) =>
    x > wx - radius && x < wx + w + radius && y > wy - radius && y < wy + h + radius
  );
}
function clampAttr(v: number) {
  return Math.min(ATTRIBUTE_MAX, Math.max(ATTRIBUTE_MIN, Math.round(v)));
}
function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}
let enemyIdSeq = 0;
let lootIdSeq = 0;
let projectileIdSeq = 0;

export class OddRoom extends Room<RoomStateSchema> {
  maxClients = MAX_PLAYERS;
  private phaseStartTime = 0;
  private lastEnemySpawn = 0;

  onCreate(options: any) {
    this.roomId = randomCode();
    this.setState(new RoomStateSchema());
    this.state.phase = "lobby";
    this.state.phaseTimer = 0;

    this.onMessage("move", (client, msg: any) => this.handleMove(client, msg));
    this.onMessage("attack", (client) => this.handleAttack(client));
    this.onMessage("ability", (client, msg: any) => this.handleAbility(client, msg));
    this.onMessage("interact", (client, msg: any) => this.handleInteract(client, msg));
    this.onMessage("ready", (client, msg: any) => this.handleReady(client, msg));

    this.setSimulationInterval(() => this.tick(), TICK_MS);
    console.log(`Room ${this.roomId} created`);
  }

  onJoin(client: Client, options: any) {
    this.handleJoin(client, options);
  }

  onLeave(client: Client) {
    this.handleLeave(client);
  }

  handleJoin(client: Client, options: any = {}) {
    const name = String(options.name ?? "Stranger").slice(0, 16);
    const sessionId = client.sessionId;
    const attributes = new AttributesSchema();
    attributes.strength = 1;
    attributes.agility = 1;
    attributes.vitality = 1;
    attributes.intelligence = 1;
    attributes.perception = 1;
    attributes.charisma = 1;
    const maxHp = 100 + attributes.vitality * HP_PER_VITALITY;
    const player = new PlayerStateSchema();
    player.sessionId = sessionId;
    player.name = name;
    player.x = SPAWN.x;
    player.y = SPAWN.y;
    player.hp = maxHp;
    player.maxHp = maxHp;
    player.attributes = attributes;
    player.level = 1;
    player.xp = 0;
    player.weapon = "fist";
    player.alive = true;
    player.qualified = false;
    player.spectating = false;
    this.state.players.set(sessionId, player);
    this.send(client, "joined", { sessionId, player: this.serializePlayer(player) });
    if (this.state.phase === "phase1") this.spawnEnemy("basic");
    console.log(`Player ${name} (${sessionId}) joined room ${this.roomId}`);
  }

  handleLeave(client: Client) {
    const sessionId = client.sessionId;
    const p = this.state.players.get(sessionId);
    if (p) { p.alive = false; p.spectating = true; this.state.players.delete(sessionId); }
    this.broadcast("left", { sessionId });
    console.log(`Player ${sessionId} left room ${this.roomId}`);
  }

  handleMove(client: Client, msg: any) {
    const p = this.state.players.get(client.sessionId);
    if (!p || !p.alive || p.spectating) return;
    if (typeof msg.x !== "number" || typeof msg.y !== "number") return;
    if (!Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return;
    const length = Math.max(1, Math.hypot(msg.x, msg.y));
    p.dx = msg.x / length;
    p.dy = msg.y / length;
  }

  handleAttack(client: Client) {
    const p = this.state.players.get(client.sessionId);
    if (!p || !p.alive || p.spectating) return;
    const now = Date.now();
    const last = Number(p.abilityCooldowns.get("attack") ?? 0);
    if (now - last < BASE_ATTACK_COOLDOWN_MS) return;
    p.abilityCooldowns.set("attack", now);
    const attackRange = BASE_ATTACK_RANGE + p.attributes.perception * 2;
    const damage = BASE_ATTACK_DAMAGE + p.attributes.strength * 3;
    for (const [eid, e] of this.state.enemies) {
      if (e.hp <= 0) continue;
      if (dist({ x: p.x, y: p.y }, { x: e.x, y: e.y }) <= attackRange + PLAYER_RADIUS) {
        this.damageEnemy(eid, damage, p);
      }
    }
    if (this.state.phase === "phase3") {
      for (const [sid, target] of this.state.players) {
        if (sid === client.sessionId || !target.alive || target.spectating) continue;
        if (dist({ x: p.x, y: p.y }, { x: target.x, y: target.y }) <= attackRange + PLAYER_RADIUS) {
          this.damagePlayer(sid, damage, client.sessionId);
        }
      }
    }
  }

  handleAbility(client: Client, msg: any) {
    const p = this.state.players.get(client.sessionId);
    if (!p || !p.alive || p.spectating) return;
    const abilityId = String(msg?.abilityId ?? "");
    if (!abilityId) return;
    const now = Date.now();
    const last = Number(p.abilityCooldowns.get(abilityId) ?? 0);
    const cooldown = this.abilityCooldownMs(abilityId);
    if (now - last < cooldown) return;
    p.abilityCooldowns.set(abilityId, now);
    if (abilityId === "emergencyFeast") {
      p.hp = Math.min(p.maxHp, p.hp + 40);
    } else if (abilityId === "groundBreaker") {
      const damage = 25 + p.attributes.strength * 4;
      const range = 140;
      for (const [eid, e] of this.state.enemies) {
        if (e.hp <= 0) continue;
        if (dist({ x: p.x, y: p.y }, { x: e.x, y: e.y }) <= range) this.damageEnemy(eid, damage, p);
      }
      if (this.state.phase === "phase3") {
        for (const [sid, target] of this.state.players) {
          if (sid === client.sessionId || !target.alive || target.spectating) continue;
          if (dist({ x: p.x, y: p.y }, { x: target.x, y: target.y }) <= range) {
            this.damagePlayer(sid, damage, client.sessionId);
          }
        }
      }
    } else if (abilityId === "tacticalNap") {
      p.hp = Math.min(p.maxHp, p.hp + 15);
    }
  }

  handleInteract(client: Client, msg: any) {
    const p = this.state.players.get(client.sessionId);
    if (!p || !p.alive || p.spectating) return;
    const targetId = String(msg?.targetId ?? "");
    const loot = this.state.loot.get(targetId);
    if (!loot || loot.collected) return;
    if (dist({ x: p.x, y: p.y }, { x: loot.x, y: loot.y }) > 60) return;
    loot.collected = true;
    this.applyLoot(p, loot.type);
  }

  handleReady(client: Client, msg: any) {
    // Lobby ready tracked loosely; match starts by timer in MVP.
  }

  tick() {
    const now = Date.now();
    this.updatePhase(now);
    const step = (PLAYER_SPEED * TICK_MS) / 1000;
    for (const p of this.state.players.values()) {
      if (!p.alive || p.spectating) { p.dx = 0; p.dy = 0; continue; }
      const nx = p.x + p.dx * step;
      const ny = p.y + p.dy * step;
      if (!blocked(nx, p.y)) p.x = nx;
      if (!blocked(p.x, ny)) p.y = ny;
      p.dx *= 0.6;
      p.dy *= 0.6;
      if (Math.abs(p.dx) < 0.05) p.dx = 0;
      if (Math.abs(p.dy) < 0.05) p.dy = 0;
      if (this.state.phase === "phase2" && this.state.destinationActive) {
        if (dist({ x: p.x, y: p.y }, this.state.destination) < 60) p.qualified = true;
      }
    }
    if (this.state.phase === "phase1") {
      for (const e of this.state.enemies.values()) {
        if (e.hp <= 0) continue;
        let target: PlayerStateSchema | null = null;
        let best = 99999;
        for (const p of this.state.players.values()) {
          if (!p.alive || p.spectating) continue;
          const d = dist({ x: e.x, y: e.y }, { x: p.x, y: p.y });
          if (d < best) { best = d; target = p; }
        }
        if (target) {
          const type = ENEMY_TYPES[e.type as keyof typeof ENEMY_TYPES];
          const chase = e.type === "basic" || e.type === "fast" || e.type === "elite";
          if (chase && best < type.detection) {
            const dx = (target.x - e.x) / best;
            const dy = (target.y - e.y) / best;
            const nx = e.x + dx * type.speed * (TICK_MS / 1000);
            const ny = e.y + dy * type.speed * (TICK_MS / 1000);
            if (!blocked(nx, e.y, 12)) e.x = nx;
            if (!blocked(e.x, ny, 12)) e.y = ny;
            e.behavior = "chase";
            if (best < 30) this.damagePlayerByEnemy(e.id, target.sessionId, type.damage);
          } else {
            e.behavior = "idle";
          }
        }
      }
      if (now - this.lastEnemySpawn > 8000) {
        this.lastEnemySpawn = now;
        const types = ["basic", "fast", "heavy", "ranged"];
        this.spawnEnemy(types[Math.floor(Math.random() * types.length)]);
      }
    }
    for (const [pid, proj] of this.state.projectiles) {
      proj.x += proj.dx * (TICK_MS / 1000) * 400;
      proj.y += proj.dy * (TICK_MS / 1000) * 400;
      proj.travelled += 400 * (TICK_MS / 1000);
      if (proj.travelled >= proj.range) { this.state.projectiles.delete(pid); continue; }
      if (this.state.phase === "phase3") {
        for (const [sid, target] of this.state.players) {
          if (sid === proj.ownerId || !target.alive || target.spectating) continue;
          if (dist({ x: proj.x, y: proj.y }, { x: target.x, y: target.y }) < 20) {
            this.damagePlayer(sid, proj.damage, proj.ownerId);
            this.state.projectiles.delete(pid);
            break;
          }
        }
      }
    }
    for (const p of this.state.players.values()) {
      for (const [key, val] of p.abilityCooldowns) {
        p.abilityCooldowns.set(key, Math.max(0, val - TICK_MS));
      }
    }
    this.broadcast("state", this.serializeState());
  }

  private updatePhase(now: number) {
    const phase = this.state.phase;
    if (!this.phaseStartTime) this.phaseStartTime = now;
    if (phase === "lobby") {
      if (now - this.phaseStartTime > 4000) this.transition("countdown");
    } else if (phase === "countdown") {
      if (now - this.phaseStartTime > 3000) this.transition("phase1");
    } else if (phase === "phase1") {
      if (now - this.phaseStartTime > PHASE1_DURATION_MS) this.transition("phaseTransition");
    } else if (phase === "phaseTransition") {
      this.state.destinationActive = true;
      this.state.destination.x = WORLD.width - 200;
      this.state.destination.y = WORLD.height / 2;
      if (now - this.phaseStartTime > PHASE_TRANSITION_DURATION_MS) this.transition("phase2");
    } else if (phase === "phase2") {
      const qualifiedCount = this.qualifiedPlayerCount();
      if (now - this.phaseStartTime > PHASE2_DURATION_MS || qualifiedCount >= Math.min(4, this.alivePlayerCount())) {
        this.transition("phase3");
      }
    } else if (phase === "phase3") {
      const survivors = this.aliveQualifiedCount();
      if (survivors <= 1) {
        const winner = survivors === 1 ? this.findSurvivor() : null;
        this.state.winner = winner ?? "";
        this.transition("matchComplete");
      } else if (now - this.phaseStartTime > PHASE3_TIME_LIMIT_MS) {
        for (const p of this.state.players.values()) {
          if (p.alive && p.qualified && !p.spectating) p.hp = Math.max(1, p.hp - 5);
        }
      }
    }
  }

  private transition(next: RoomStateSchema["phase"]) {
    this.state.phase = next;
    this.state.phaseTimer = 0;
    this.phaseStartTime = Date.now();
    this.broadcast("phaseChanged", { phase: next });
    console.log(`Phase -> ${next}`);
  }

  private damageEnemy(enemyId: string, damage: number, source: PlayerStateSchema) {
    const e = this.state.enemies.get(enemyId);
    if (!e || e.hp <= 0) return;
    e.hp = Math.max(0, e.hp - damage);
    if (e.hp <= 0) {
      source.xp = Math.min(99, source.xp + 20);
      if (source.xp >= 100 * source.level) {
        source.level += 1;
        source.xp = 0;
        source.maxHp += 20;
        source.hp = source.maxHp;
      }
      this.dropLoot(e.x, e.y, e.type);
    }
  }

  private damagePlayer(sessionId: string, damage: number, sourceId: string) {
    const p = this.state.players.get(sessionId);
    if (!p || !p.alive || p.spectating) return;
    p.hp = Math.max(0, p.hp - damage);
    if (p.hp <= 0) {
      p.alive = false;
      if (this.state.phase === "phase3") this.checkPhase3End();
    }
  }

  private damagePlayerByEnemy(enemyId: string, sessionId: string, damage: number) {
    this.damagePlayer(sessionId, damage, enemyId);
  }

  private checkPhase3End() {
    const survivors = this.aliveQualifiedCount();
    if (survivors <= 1) {
      const winner = survivors === 1 ? this.findSurvivor() : null;
      this.state.winner = winner ?? "";
      this.transition("matchComplete");
    }
  }

  private dropLoot(x: number, y: number, enemyType: string) {
    const typeTable = ENEMY_TYPES[enemyType as keyof typeof ENEMY_TYPES];
    const lootType = typeTable.loot[Math.floor(Math.random() * typeTable.loot.length)];
    const id = `loot_${++lootIdSeq}`;
    const loot = new LootStateSchema();
    loot.id = id;
    loot.type = lootType as any;
    loot.x = x;
    loot.y = y;
    loot.collected = false;
    this.state.loot.set(id, loot);
    setTimeout(() => this.state.loot.delete(id), 30000);
  }

  private applyLoot(p: PlayerStateSchema, type: string) {
    if (type === "health") p.hp = Math.min(p.maxHp, p.hp + 40);
    else if (type === "boost") p.attributes.agility = clampAttr(p.attributes.agility + 1);
    else if (type === "weapon") p.weapon = "sword";
    else if (type === "material") p.xp += 10;
    else if (type === "rare") { p.xp += 30; p.attributes.strength = clampAttr(p.attributes.strength + 1); }
  }

  private spawnEnemy(type: string) {
    const id = `enemy_${++enemyIdSeq}`;
    const typeDef = ENEMY_TYPES[type as keyof typeof ENEMY_TYPES] ?? ENEMY_TYPES.basic;
    const side = Math.floor(Math.random() * 4);
    let x = 0, y = 0;
    if (side === 0) { x = 40; y = Math.random() * WORLD.height; }
    else if (side === 1) { x = WORLD.width - 40; y = Math.random() * WORLD.height; }
    else if (side === 2) { x = Math.random() * WORLD.width; y = 40; }
    else { x = Math.random() * WORLD.width; y = WORLD.height - 40; }
    const e = new EnemyStateSchema();
    e.id = id;
    e.type = type as any;
    e.x = x;
    e.y = y;
    e.hp = typeDef.hp;
    e.maxHp = typeDef.hp;
    e.behavior = "idle";
    this.state.enemies.set(id, e);
  }

  private alivePlayerCount() {
    let n = 0;
    for (const p of this.state.players.values()) if (p.alive && !p.spectating) n++;
    return n;
  }

  private qualifiedPlayerCount() {
    let n = 0;
    for (const p of this.state.players.values()) if (p.qualified) n++;
    return n;
  }

  private aliveQualifiedCount() {
    let n = 0;
    for (const p of this.state.players.values()) if (p.alive && p.qualified && !p.spectating) n++;
    return n;
  }

  private findSurvivor() {
    for (const p of this.state.players.values()) if (p.alive && p.qualified && !p.spectating) return p.sessionId;
    return null;
  }

  private abilityCooldownMs(id: string) {
    const table: Record<string, number> = {
      attack: BASE_ATTACK_COOLDOWN_MS,
      emergencyFeast: 8000,
      groundBreaker: 10000,
      tacticalNap: 12000,
    };
    return table[id] ?? 5000;
  }

  private serializePlayer(p: PlayerStateSchema): PlayerState {
    return {
      sessionId: p.sessionId, name: p.name, x: p.x, y: p.y, dx: p.dx, dy: p.dy,
      hp: p.hp, maxHp: p.maxHp,
      attributes: { strength: p.attributes.strength, agility: p.attributes.agility, vitality: p.attributes.vitality,
        intelligence: p.attributes.intelligence, perception: p.attributes.perception, charisma: p.attributes.charisma },
      level: p.level, xp: p.xp, weapon: p.weapon, abilityCooldowns: {},
      alive: p.alive, qualified: p.qualified, spectating: p.spectating,
    };
  }

  private serializeState(): RoomState {
    return {
      phase: this.state.phase as RoomState["phase"], phaseTimer: this.state.phaseTimer, players: {}, enemies: {},
      loot: {}, projectiles: {}, winner: this.state.winner,
      destination: { x: this.state.destination.x, y: this.state.destination.y },
    };
  }
}

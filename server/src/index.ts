import { Server, Room, Client } from "colyseus";

const SPEED = 220, RADIUS = 18, TICK_MS = 50;
const WORLD = { width: 1600, height: 1200 };
// Same walls as client/src/map.ts: [x, y, width, height]
const WALLS = [[400, 250, 80, 400], [800, 150, 400, 60], [700, 600, 300, 80], [1200, 450, 80, 450], [300, 900, 500, 60]];

type Player = { name: string; x: number; y: number; dx: number; dy: number };

const blocked = (x: number, y: number) =>
  x < RADIUS || y < RADIUS || x > WORLD.width - RADIUS || y > WORLD.height - RADIUS ||
  WALLS.some(([wx, wy, w, h]) => x > wx - RADIUS && x < wx + w + RADIUS && y > wy - RADIUS && y < wy + h + RADIUS);

class OddRoom extends Room {
  maxClients = 10;
  players: Record<string, Player> = {};

  onCreate() {
    // Short room code that friends can type (letters only)
    this.roomId = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)]).join("");
    // Clients send only a direction. The server decides positions.
    this.onMessage("move", (client, msg) => {
      const p = this.players[client.sessionId];
      if (!p || !Number.isFinite(msg?.x) || !Number.isFinite(msg?.y)) return;
      const length = Math.max(1, Math.hypot(msg.x, msg.y));
      p.dx = msg.x / length;
      p.dy = msg.y / length;
    });
    this.setSimulationInterval(() => this.tick(), TICK_MS);
  }

  onJoin(client: Client, options: { name?: unknown }) {
    const name = String(options?.name ?? "Stranger").slice(0, 16);
    this.players[client.sessionId] = { name, x: 200, y: 200, dx: 0, dy: 0 };
  }

  onLeave(client: Client) {
    delete this.players[client.sessionId];
  }

  tick() {
    const step = (SPEED * TICK_MS) / 1000;
    for (const p of Object.values(this.players)) {
      const x = p.x + p.dx * step, y = p.y + p.dy * step;
      if (!blocked(x, p.y)) p.x = x;
      if (!blocked(p.x, y)) p.y = y;
    }
    this.broadcast("players", this.players);
  }
}

const server = new Server();
server.define("odd", OddRoom);
server.listen(Number(process.env.PORT ?? 2567));

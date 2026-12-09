import Phaser from "phaser";
import { WORLD } from "../../../shared/src/game-data/map";

export default class RaceScene extends Phaser.Scene {
  private room: any;
  private sessionId: string = "";
  private players = new Map<string, { container: Phaser.GameObjects.Container; name: Phaser.GameObjects.Text }>();
  private hazards: Phaser.GameObjects.Arc[] = [];
  private cam!: Phaser.Cameras.Scene2D.Camera;
  private keys: any;
  private stick = { active: false, dx: 0, dy: 0, downX: 0, downY: 0 };
  private lastSend = "";
  private arrow!: Phaser.GameObjects.Text;
  private dest!: Phaser.GameObjects.Graphics;
  private hudEl!: HTMLDivElement;

  init(data: { room: any }) {
    this.room = data.room;
    this.sessionId = this.room.sessionId;
  }

  create() {
    this.cam = this.cameras.main;
    this.cam.setBounds(0, 0, WORLD.width, WORLD.height);
    this.cam.setBackgroundColor("#2d1b3d");

    this.add.rectangle(0, 0, WORLD.width, WORLD.height, 0x2d1b3d).setOrigin(0);

    // Destination marker
    this.dest = this.add.graphics();
    this.dest.fillStyle(0xffd166, 1);
    this.dest.fillCircle(WORLD.width - 200, WORLD.height / 2, 24);
    this.add.text(WORLD.width - 200, WORLD.height / 2 - 40, "FINAL", {
      fontSize: "18px", color: "#ffd166"
    }).setOrigin(0.5);

    // Direction arrow (HUD, screen space)
    this.arrow = this.add.text(20, 20, "▲", { fontSize: "28px", color: "#ffd166" });
    this.arrow.setScrollFactor(0);

    // Hazards: damage zones
    for (let i = 0; i < 6; i++) {
      const hx = 400 + Math.random() * 800;
      const hy = 200 + Math.random() * 800;
      const zone = this.add.circle(hx, hy, 60, 0xff0000, 0.15);
      zone.setStrokeStyle(2, 0xff0000);
      this.hazards.push(zone);
    }

    this.keys = this.input.keyboard!.addKeys("W,A,S,D,UP,LEFT,DOWN,RIGHT,SPACE");

    this.input.on("pointerdown", (p: any) => { this.stick.active = true; this.stick.downX = p.x; this.stick.downY = p.y; });
    this.input.on("pointermove", (p: any) => {
      if (!this.stick.active) return;
      this.stick.dx = (p.x - this.stick.downX) / 60;
      this.stick.dy = (p.y - this.stick.downY) / 60;
      const m = Math.hypot(this.stick.dx, this.stick.dy);
      if (m > 1) { this.stick.dx /= m; this.stick.dy /= m; }
    });
    this.input.on("pointerup", () => { this.stick.active = false; this.stick.dx = 0; this.stick.dy = 0; });

    this.buildHUD();

    this.room.onMessage("state", (state: any) => this.renderState(state));
    this.room.onMessage("phaseChanged", (msg: any) => {
      if (msg.phase === "phase3") this.scene.start("ArenaScene", { room: this.room });
    });
    this.room.onLeave(() => { this.hudEl.textContent = "Disconnected. Reload to rejoin."; });

    this.input.keyboard!.on("keydown-SPACE", () => this.room.send("attack", {}));
  }

  private buildHUD() {
    const prev = document.getElementById("odd-hud");
    if (prev) prev.remove();
    const el = document.createElement("div");
    el.id = "odd-hud";
    el.style.position = "absolute";
    el.style.top = "8px";
    el.style.left = "8px";
    el.style.color = "#fff";
    el.style.fontFamily = "sans-serif";
    el.style.fontSize = "14px";
    el.style.pointerEvents = "none";
    el.innerHTML = `<div style="font-weight:bold">PHASE 2 — THE FINAL RACE</div>
      <div id="odd-dist">Distance to destination: --</div>
      <div id="odd-hp">HP: 100/100</div>
      <div style="font-size:11px;color:#aaa">Reach the golden marker · Avoid red zones · SPACE attack</div>
    `;
    document.body.appendChild(el);
    this.hudEl = el;
  }

  private renderState(state: any) {
    const incoming: string[] = [];
    for (const [id, p] of Object.entries(state.players || {}) as [string, any][]) {
      incoming.push(id);
      const mine = id === this.sessionId;
      let entry = this.players.get(id);
      if (!entry) {
        const color = mine ? 0xffd166 : 0xef476f;
        const body = this.add.circle(0, 0, 16, color).setStrokeStyle(2, 0xffffff);
        const name = this.add.text(0, -28, p.name || "Stranger", { fontSize: "12px", color: "#fff" }).setOrigin(0.5);
        entry = { container: this.add.container(p.x, p.y, [body, name]), name };
        this.players.set(id, entry);
        if (mine) this.cam.startFollow(entry.container);
      }
      entry.container.x += (p.x - entry.container.x) * 0.3;
      entry.container.y += (p.y - entry.container.y) * 0.3;
      if (mine) {
        const d = Math.hypot(p.x - (WORLD.width - 200), p.y - WORLD.height / 2);
        document.getElementById("odd-dist")!.textContent = `Distance: ${Math.floor(d)}`;
        document.getElementById("odd-hp")!.textContent = `HP: ${Math.floor(p.hp)}/${p.maxHp}`;
        // Point arrow toward destination (screen space approximate)
        const dx = (WORLD.width - 200) - p.x;
        const dy = (WORLD.height / 2) - p.y;
        const angle = Math.atan2(dy, dx);
        this.arrow.setPosition(20, 20);
        this.arrow.text = "▲";
        // rotate arrow via style
        (this.arrow as any).setRotation(angle);
      }
    }
    for (const [id, entry] of this.players) {
      if (!incoming.includes(id)) { entry.container.destroy(); this.players.delete(id); }
    }
  }

  update() {
    const k = this.keys;
    let x = Number(k.D.isDown || k.RIGHT.isDown) - Number(k.A.isDown || k.LEFT.isDown);
    let y = Number(k.S.isDown || k.DOWN.isDown) - Number(k.W.isDown || k.UP.isDown);
    if (this.stick.active) { x = this.stick.dx; y = this.stick.dy; }
    const msg = JSON.stringify({ x, y });
    if (msg !== this.lastSend) {
      this.room.send("move", { x, y });
      this.lastSend = msg;
    }
  }
}

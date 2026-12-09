import Phaser from "phaser";
import { WORLD, WALLS, SPAWN } from "../../../shared/src/game-data/map";

export default class WorldScene extends Phaser.Scene {
  private room: any;
  private sessionId: string = "";
  private players = new Map<string, { container: Phaser.GameObjects.Container; name: Phaser.GameObjects.Text; body: Phaser.GameObjects.Arc }>();
  private enemies = new Map<string, Phaser.GameObjects.Container>();
  private loot = new Map<string, Phaser.GameObjects.Container>();
  private keys: any;
  private stick = { active: false, dx: 0, dy: 0, downX: 0, downY: 0 };
  private cam!: Phaser.Cameras.Scene2D.Camera;
  private lastSend = "";
  private attackBtn!: HTMLButtonElement;
  private abilityBtns: HTMLButtonElement[] = [];
  private hudEl!: HTMLDivElement;
  private phaseEl!: HTMLSpanElement;

  init(data: { room: any }) {
    this.room = data.room;
    this.sessionId = this.room.sessionId;
  }

  create() {
    this.cam = this.cameras.main;
    this.cam.setBounds(0, 0, WORLD.width, WORLD.height);
    this.cam.setBackgroundColor("#1b1530");

    this.add.rectangle(0, 0, WORLD.width, WORLD.height, 0x2f5d46).setOrigin(0);
    for (const [x, y, w, h] of WALLS) {
      this.add.rectangle(x, y, w, h, 0x6b5b7b).setOrigin(0);
    }

    this.keys = this.input.keyboard!.addKeys("W,A,S,D,UP,LEFT,DOWN,RIGHT,SPACE");

    this.input.on("pointerdown", (p: any) => {
      this.stick.active = true;
      this.stick.downX = p.x;
      this.stick.downY = p.y;
    });
    this.input.on("pointermove", (p: any) => {
      if (!this.stick.active) return;
      this.stick.dx = (p.x - this.stick.downX) / 60;
      this.stick.dy = (p.y - this.stick.downY) / 60;
      const m = Math.hypot(this.stick.dx, this.stick.dy);
      if (m > 1) { this.stick.dx /= m; this.stick.dy /= m; }
    });
    this.input.on("pointerup", () => {
      this.stick.active = false;
      this.stick.dx = 0;
      this.stick.dy = 0;
    });

    this.buildHUD();
    this.buildControls();

    this.room.onMessage("state", (state: any) => this.renderState(state));
    this.room.onMessage("phaseChanged", (msg: any) => this.onPhaseChanged(msg.phase));
    this.room.onLeave(() => {
      this.hudEl.textContent = "Disconnected. Reload to rejoin.";
    });

    this.input.keyboard!.on("keydown-SPACE", () => this.room.send("attack", {}));
    this.input.keyboard!.on("keydown-ONE", () => this.room.send("ability", { abilityId: "emergencyFeast" }));
    this.input.keyboard!.on("keydown-TWO", () => this.room.send("ability", { abilityId: "groundBreaker" }));

    this.physics.world.setBounds(0, 0, WORLD.width, WORLD.height);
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
    el.innerHTML = `
      <div style="font-weight:bold">ODDVERSE</div>
      <div>Phase: <span id="odd-phase">lobby</span></div>
      <div id="odd-hp">HP: 100/100</div>
      <div id="odd-xp">Lvl 1  XP: 0</div>
      <div style="font-size:11px;color:#aaa">WASD/joystick move · SPACE attack · 1 feast · 2 ground breaker</div>
    `;
    document.body.appendChild(el);
    this.hudEl = el;
    this.phaseEl = el.querySelector("#odd-phase")!;
  }

  private buildControls() {
    const wrap = document.createElement("div");
    wrap.style.position = "absolute";
    wrap.style.right = "16px";
    wrap.style.bottom = "16px";
    wrap.style.display = "grid";
    wrap.style.gap = "8px";
    wrap.style.pointerEvents = "auto";
    document.body.appendChild(wrap);

    this.attackBtn = document.createElement("button");
    this.attackBtn.textContent = "Attack";
    this.attackBtn.style.fontSize = "1rem";
    this.attackBtn.style.padding = "10px 18px";
    this.attackBtn.style.pointerEvents = "auto";
    this.attackBtn.onclick = () => this.room.send("attack", {});
    wrap.appendChild(this.attackBtn);

    ["emergencyFeast", "groundBreaker", "tacticalNap"].forEach((id) => {
      const b = document.createElement("button");
      b.textContent = id;
      b.style.fontSize = "0.85rem";
      b.style.padding = "8px 12px";
      b.style.pointerEvents = "auto";
      b.onclick = () => this.room.send("ability", { abilityId: id });
      wrap.appendChild(b);
      this.abilityBtns.push(b);
    });
  }

  private onPhaseChanged(phase: string) {
    if (this.phaseEl) this.phaseEl.textContent = phase;
  }

  private renderState(state: any) {
    const incoming: string[] = [];
    for (const [id, p] of Object.entries(state.players || {}) as [string, any][]) {
      incoming.push(id);
      let entry = this.players.get(id);
      const mine = id === this.sessionId;
      if (!entry) {
        const color = mine ? 0xffd166 : 0xef476f;
        const body = this.add.circle(0, 0, 16, color).setStrokeStyle(2, 0xffffff);
        const name = this.add.text(0, -28, p.name || "Stranger", { fontSize: "12px", color: "#fff" }).setOrigin(0.5);
        const container = this.add.container(p.x, p.y, [body, name]);
        entry = { container, name, body };
        this.players.set(id, entry);
        if (mine) this.cam.startFollow(container);
      }
      entry.container.x += (p.x - entry.container.x) * 0.3;
      entry.container.y += (p.y - entry.container.y) * 0.3;
      entry.name.text = p.name || "Stranger";
      entry.name.setColor(mine ? "#ffd166" : "#fff");
      if (mine) {
        const hpEl = document.getElementById("odd-hp");
        const xpEl = document.getElementById("odd-xp");
        if (hpEl) hpEl.textContent = `HP: ${Math.floor(p.hp)}/${p.maxHp}`;
        if (xpEl) xpEl.textContent = `Lvl ${p.level}  XP: ${p.xp}`;
      }
    }
    for (const [id, entry] of this.players) {
      if (!incoming.includes(id)) {
        entry.container.destroy();
        this.players.delete(id);
      }
    }

    const enemyIds: string[] = [];
    for (const [id, e] of Object.entries(state.enemies || {}) as [string, any][]) {
      enemyIds.push(id);
      if (e.hp <= 0) continue;
      let c = this.enemies.get(id);
      if (!c) {
        const color = e.type === "elite" ? 0x9b5de5 : (e.type === "ranged" ? 0xf4a261 : 0xef476f);
        const body = this.add.circle(0, 0, 14, color);
        c = this.add.container(e.x, e.y, [body]);
        this.enemies.set(id, c);
      }
      c.x += (e.x - c.x) * 0.3;
      c.y += (e.y - c.y) * 0.3;
    }
    for (const [id, c] of this.enemies) {
      if (!enemyIds.includes(id)) { c.destroy(); this.enemies.delete(id); }
    }

    const lootIds: string[] = [];
    for (const [id, l] of Object.entries(state.loot || {}) as [string, any][]) {
      lootIds.push(id);
      if (l.collected) continue;
      let c = this.loot.get(id);
      if (!c) {
        const color = l.type === "rare" ? 0xffd166 : (l.type === "health" ? 0x06d6a0 : 0x2ec4b6);
        const body = this.add.circle(0, 0, 10, color);
        c = this.add.container(l.x, l.y, [body]);
        this.loot.set(id, c);
      }
      c.x += (l.x - c.x) * 0.3;
      c.y += (l.y - c.y) * 0.3;
    }
    for (const [id, c] of this.loot) {
      if (!lootIds.includes(id)) { c.destroy(); this.loot.delete(id); }
    }
  }

  update() {
    this.sendInput();
  }

  private sendInput() {
    const k = this.keys;
    let x = Number(k.D.isDown || k.RIGHT.isDown) - Number(k.A.isDown || k.LEFT.isDown);
    let y = Number(k.S.isDown || k.DOWN.isDown) - Number(k.W.isDown || k.UP.isDown);
    if (this.stick.active) {
      x = this.stick.dx;
      y = this.stick.dy;
    }
    const msg = JSON.stringify({ x, y });
    if (msg !== this.lastSend) {
      this.room.send("move", { x, y });
      this.lastSend = msg;
    }
  }
}

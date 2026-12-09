import Phaser from "phaser";
import { WORLD } from "../../../shared/src/game-data/map";

export default class ArenaScene extends Phaser.Scene {
  private room: any;
  private sessionId: string = "";
  private players = new Map<string, { container: Phaser.GameObjects.Container; name: Phaser.GameObjects.Text }>();
  private cam!: Phaser.Cameras.Scene2D.Camera;
  private keys: any;
  private stick = { active: false, dx: 0, dy: 0, downX: 0, downY: 0 };
  private lastSend = "";
  private winnerEl!: HTMLDivElement;
  private arenaBounds = { x: 500, y: 300, w: 600, h: 600 };

  init(data: { room: any }) {
    this.room = data.room;
    this.sessionId = this.room.sessionId;
  }

  create() {
    this.cam = this.cameras.main;
    this.cam.setBounds(this.arenaBounds.x, this.arenaBounds.y, this.arenaBounds.w, this.arenaBounds.h);
    this.cam.centerOn(this.arenaBounds.x + this.arenaBounds.w / 2, this.arenaBounds.y + this.arenaBounds.h / 2);

    // Arena floor
    this.add.rectangle(this.arenaBounds.x, this.arenaBounds.y, this.arenaBounds.w, this.arenaBounds.h, 0x4a1c4a).setOrigin(0);
    // Arena border
    this.add.rectangle(this.arenaBounds.x, this.arenaBounds.y, this.arenaBounds.w, this.arenaBounds.h, 0xffd166, 0).setOrigin(0).setStrokeStyle(4, 0xffd166);
    this.add.text(this.arenaBounds.x + this.arenaBounds.w / 2, this.arenaBounds.y - 30, "FINAL SHOWDOWN", {
      fontSize: "28px", color: "#ffd166"
    }).setOrigin(0.5);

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

    this.buildResultUI();

    this.room.onMessage("state", (state: any) => this.renderState(state));
    this.room.onMessage("matchOver", (msg: any) => this.showWinner(msg.winner));
    this.room.onLeave(() => {});
    this.input.keyboard!.on("keydown-SPACE", () => this.room.send("attack", {}));
  }

  private buildResultUI() {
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
    el.innerHTML = `<div style="font-weight:bold">PHASE 3 — FINAL SHOWDOWN</div>
      <div id="odd-hp">HP: 100/100</div>
      <div style="font-size:11px;color:#aaa">Last survivor wins · SPACE attack</div>
    `;
    document.body.appendChild(el);
    this.winnerEl = document.createElement("div");
    this.winnerEl.style.position = "absolute";
    el.parentNode!.insertBefore(this.winnerEl, el.nextSibling);
    this.winnerEl.style.left = "50%";
    this.winnerEl.style.top = "40%";
    this.winnerEl.style.transform = "translate(-50%, -50%)";
    this.winnerEl.style.color = "#ffd166";
    this.winnerEl.style.fontSize = "32px";
    this.winnerEl.style.fontWeight = "bold";
    this.winnerEl.style.textAlign = "center";
    this.winnerEl.style.display = "none";
    document.body.appendChild(this.winnerEl);
  }

  private showWinner(winnerSessionId: string | null) {
    let text = "Match over — draw";
    for (const [id, entry] of this.players) {
      if (id === winnerSessionId) { text = `${entry.name.text} wins!`; break; }
    }
    this.winnerEl.textContent = text;
    this.winnerEl.style.display = "block";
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
        document.getElementById("odd-hp")!.textContent = `HP: ${Math.floor(p.hp)}/${p.maxHp}`;
        if (!p.alive) {
          entry.container.setAlpha(0.4);
        }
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

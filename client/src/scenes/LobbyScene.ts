import Phaser from "phaser";

export default class LobbyScene extends Phaser.Scene {
  private room: any;
  private playersEl!: HTMLDivElement;
  private startBtn!: HTMLButtonElement;
  private backBtn!: HTMLButtonElement;

  init(data: { room: any }) {
    this.room = data.room;
  }

  create() {
    this.add.text(400, 100, "LOBBY", { fontSize: "40px", color: "#ffd166" }).setOrigin(0.5);
    this.add.text(400, 150, `Room code: ${this.room.roomId}`, {
      fontSize: "20px", color: "#e0e0e0"
    }).setOrigin(0.5);

    this.buildUI();

    this.room.onMessage("players", (players: any) => this.renderPlayers(players));
    this.room.onMessage("state", (state: any) => {
      if (state.phase !== "lobby") {
        this.scene.stop("LobbyScene");
        this.scene.start("WorldScene", { room: this.room });
      }
    });
    this.room.onLeave(() => {
      this.renderPlayers(this.room.state ? this.room.state.players : {});
    });
  }

  private buildUI() {
    const prev = document.getElementById("odd-lobby-ui");
    if (prev) prev.remove();
    const ui = document.createElement("div");
    ui.id = "odd-lobby-ui";
    ui.style.position = "absolute";
    ui.style.left = "50%";
    ui.style.top = "55%";
    ui.style.transform = "translate(-50%, -50%)";
    ui.style.display = "grid";
    ui.style.gap = "10px";
    ui.style.textAlign = "center";
    ui.style.width = "300px";
    ui.style.pointerEvents = "auto";
    document.body.appendChild(ui);

    this.playersEl = document.createElement("div");
    this.playersEl.style.color = "#fff";
    this.playersEl.style.fontSize = "1rem";
    ui.appendChild(this.playersEl);

    this.startBtn = document.createElement("button");
    this.startBtn.textContent = "Start match";
    this.startBtn.style.fontSize = "1rem";
    this.startBtn.style.padding = "8px";
    ui.appendChild(this.startBtn);

    this.backBtn = document.createElement("button");
    this.backBtn.textContent = "Back";
    this.backBtn.style.fontSize = "1rem";
    this.backBtn.style.padding = "8px";
    ui.appendChild(this.backBtn);

    this.startBtn.onclick = () => {
      // MVP: start immediately; the server moves lobby->countdown->phase1
    };
    this.backBtn.onclick = () => {
      const el = document.getElementById("odd-lobby-ui");
      if (el) el.remove();
      this.scene.start("MenuScene");
    };
  }

  private renderPlayers(players: any) {
    const list = Object.values(players).map((p: any) => `• ${p.name} ${p.alive ? "" : "(spectating)"}`).join("<br>");
    this.playersEl.innerHTML = `<div style="font-weight:bold">Players (${Object.keys(players).length}/10)</div>${list}`;
  }
}

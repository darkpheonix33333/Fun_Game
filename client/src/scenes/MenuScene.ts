import Phaser from "phaser";
import { Client } from "colyseus.js";

export default class MenuScene extends Phaser.Scene {
  private client!: Client;
  private nameInput!: HTMLInputElement;
  private createBtn!: HTMLButtonElement;
  private joinInput!: HTMLInputElement;
  private joinBtn!: HTMLButtonElement;
  private errorEl!: HTMLParagraphElement;

  create() {
    this.add.text(400, 120, "ODDVERSE", {
      fontSize: "48px", color: "#ffd166", fontFamily: "monospace"
    }).setOrigin(0.5);
    this.add.text(400, 170, "Normal people. Extraordinary problems.", {
      fontSize: "16px", color: "#e0e0e0"
    }).setOrigin(0.5);

    this.buildUI();

    // Same computer or same Wi-Fi: server runs on the host that served this page
    this.client = new Client(`ws://${window.location.hostname}:2567`);
  }

  private buildUI() {
    // Remove any previous UI
    const existing = document.getElementById("odd-ui");
    if (existing) existing.remove();

    const ui = document.createElement("div");
    ui.id = "odd-ui";
    ui.style.position = "absolute";
    ui.style.left = "50%";
    ui.style.top = "50%";
    ui.style.transform = "translate(-50%, -50%)";
    ui.style.display = "grid";
    ui.style.gap = "10px";
    ui.style.textAlign = "center";
    ui.style.width = "260px";
    ui.style.pointerEvents = "auto";
    document.body.appendChild(ui);

    this.nameInput = document.createElement("input");
    this.nameInput.placeholder = "Your name";
    this.nameInput.maxLength = 16;
    this.nameInput.value = localStorage.getItem("oddverse_name") || "Stranger";
    this.nameInput.style.fontSize = "1rem";
    this.nameInput.style.padding = "8px";
    ui.appendChild(this.nameInput);

    this.createBtn = document.createElement("button");
    this.createBtn.textContent = "Create room";
    this.createBtn.style.fontSize = "1rem";
    this.createBtn.style.padding = "8px";
    ui.appendChild(this.createBtn);

    this.joinInput = document.createElement("input");
    this.joinInput.placeholder = "Room code";
    this.joinInput.maxLength = 5;
    this.joinInput.style.fontSize = "1rem";
    this.joinInput.style.padding = "8px";
    ui.appendChild(this.joinInput);

    this.joinBtn = document.createElement("button");
    this.joinBtn.textContent = "Join room";
    this.joinBtn.style.fontSize = "1rem";
    this.joinBtn.style.padding = "8px";
    ui.appendChild(this.joinBtn);

    this.errorEl = document.createElement("p");
    this.errorEl.style.color = "#ff6b6b";
    this.errorEl.style.fontSize = "0.85rem";
    this.errorEl.textContent = "";
    ui.appendChild(this.errorEl);

    this.createBtn.onclick = () => this.createRoom();
    this.joinBtn.onclick = () => this.joinRoom();
    // Allow enter key
    this.nameInput.onkeydown = (e) => { if (e.key === "Enter") this.createRoom(); };
    this.joinInput.onkeydown = (e) => { if (e.key === "Enter") this.joinRoom(); };
  }

  private setBusy(b: boolean) {
    this.createBtn.disabled = b;
    this.joinBtn.disabled = b;
    this.errorEl.textContent = b ? "Connecting..." : "";
  }

  private async createRoom() {
    const name = this.nameInput.value.trim() || "Stranger";
    localStorage.setItem("oddverse_name", name);
    this.setBusy(true);
    try {
      const room = await this.client.create("odd", { name });
      this.startGame(room);
    } catch (e: any) {
      this.setBusy(false);
      this.errorEl.textContent = "Could not create room. Is the server running?";
      console.error(e);
    }
  }

  private async joinRoom() {
    const name = this.nameInput.value.trim() || "Stranger";
    const code = this.joinInput.value.trim().toUpperCase();
    if (!code) {
      this.errorEl.textContent = "Enter a room code.";
      return;
    }
    localStorage.setItem("oddverse_name", name);
    this.setBusy(true);
    try {
      const room = await this.client.joinById(code, { name });
      this.startGame(room);
    } catch (e: any) {
      this.setBusy(false);
      this.errorEl.textContent = "Could not join. Check the code and server.";
      console.error(e);
    }
  }

  private startGame(room: any) {
    const el = document.getElementById("odd-ui");
    if (el) el.remove();
    this.scene.start("WorldScene", { room });
  }
}

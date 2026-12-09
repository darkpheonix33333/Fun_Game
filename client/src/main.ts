import Phaser from "phaser";
import { Client, Room } from "colyseus.js";
import { WORLD, WALLS } from "./map";

type Player = { name: string; x: number; y: number };
const STICK_RADIUS = 60;
const element = (id: string) => document.getElementById(id)!;
const value = (id: string) => (element(id) as HTMLInputElement).value.trim();

class WorldScene extends Phaser.Scene {
  private room!: Room;
  private latest: Record<string, Player> = {};
  private avatars = new Map<string, Phaser.GameObjects.Container>();
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private lastSent = "";

  init(data: { room: Room }) {
    this.room = data.room;
    this.room.onMessage("players", (players) => (this.latest = players));
    this.room.onLeave(() => (element("hud").textContent = "Disconnected. Reload to join again."));
  }

  create() {
    this.add.rectangle(0, 0, WORLD.width, WORLD.height, 0x2f5d46).setOrigin(0);
    for (const [x, y, w, h] of WALLS) this.add.rectangle(x, y, w, h, 0x6b5b7b).setOrigin(0);
    this.cameras.main.setBounds(0, 0, WORLD.width, WORLD.height);
    this.keys = this.input.keyboard!.addKeys("W,A,S,D,UP,LEFT,DOWN,RIGHT") as typeof this.keys;
  }

  update() {
    this.sendInput();
    this.drawPlayers();
  }

  // Only the direction is sent, and only when it changes
  private sendInput() {
    const k = this.keys;
    let x = Number(k.D.isDown || k.RIGHT.isDown) - Number(k.A.isDown || k.LEFT.isDown);
    let y = Number(k.S.isDown || k.DOWN.isDown) - Number(k.W.isDown || k.UP.isDown);
    const p = this.input.activePointer;
    if (p.isDown) {
      x = Math.round(((p.x - p.downX) / STICK_RADIUS) * 10) / 10;
      y = Math.round(((p.y - p.downY) / STICK_RADIUS) * 10) / 10;
    }
    const message = JSON.stringify({ x, y });
    if (message !== this.lastSent) this.room.send("move", { x, y });
    this.lastSent = message;
  }

  private drawPlayers() {
    for (const [id, player] of Object.entries(this.latest)) {
      let avatar = this.avatars.get(id);
      if (!avatar) {
        const mine = id === this.room.sessionId;
        avatar = this.add.container(player.x, player.y, [
          this.add.circle(0, 0, 18, mine ? 0xffd166 : 0xef476f),
          this.add.text(0, -34, player.name).setOrigin(0.5),
        ]);
        this.avatars.set(id, avatar);
        if (mine) this.cameras.main.startFollow(avatar);
      }
      // Glide toward the server position to hide network jitter
      avatar.x += (player.x - avatar.x) * 0.3;
      avatar.y += (player.y - avatar.y) * 0.3;
    }
    for (const [id, avatar] of this.avatars) {
      if (!this.latest[id]) {
        avatar.destroy();
        this.avatars.delete(id);
      }
    }
  }
}

// Same computer or same Wi-Fi: the server runs on the host that served this page
const client = new Client(`ws://${location.hostname}:2567`);

async function enter(connect: () => Promise<Room>) {
  const buttons = document.querySelectorAll("button");
  buttons.forEach((b) => (b.disabled = true));
  try {
    const room = await connect();
    element("menu").remove();
    element("hud").textContent = `Room code: ${room.roomId}`;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: "game",
      scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
    });
    game.scene.add("world", WorldScene, true, { room });
  } catch (error) {
    console.error(error);
    element("error").textContent = "Could not connect. Check the code and that the server is running.";
    buttons.forEach((b) => (b.disabled = false));
  }
}

const options = () => ({ name: value("name") || "Stranger" });
element("create").onclick = () => enter(() => client.create("odd", options()));
element("join").onclick = () => enter(() => client.joinById(value("code").toUpperCase(), options()));

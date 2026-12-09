import { Client, Room } from "colyseus.js";

// Thin wrapper around colyseus.js so the rest of the client
// talks to a single, typed connection.
export class GameClient {
  private client: Client;
  private room: Room | null = null;

  constructor(url: string) {
    this.client = new Client(url);
  }

  async createRoom(roomName: string, options: any) {
    this.room = await this.client.create(roomName, options);
    return this.room;
  }

  async joinRoom(roomId: string, options: any) {
    this.room = await this.client.joinById(roomId, options);
    return this.room;
  }

  getRoom() {
    return this.room;
  }

  send(type: string, payload: any) {
    if (this.room) this.room.send(type, payload);
  }

  onMessage(type: string, cb: (msg: any) => void) {
    if (this.room) this.room.onMessage(type, cb);
  }

  onLeave(cb: () => void) {
    if (this.room) this.room.onLeave(() => cb());
  }

  disconnect() {
    if (this.room) this.room.leave();
  }
}

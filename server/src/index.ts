import { Server } from "colyseus";
import { OddRoom } from "./rooms/OddRoom";

const PORT = Number(process.env.PORT ?? 2567);

const server = new Server();
server.define("odd", OddRoom);
server.listen(PORT);

console.log(`ODDVERSE server listening on port ${PORT}`);

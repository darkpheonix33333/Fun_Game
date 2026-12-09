import Phaser from "phaser";
import MenuScene from "./scenes/MenuScene";
import LobbyScene from "./scenes/LobbyScene";
import WorldScene from "./scenes/WorldScene";
import RaceScene from "./scenes/RaceScene";
import ArenaScene from "./scenes/ArenaScene";

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game",
  scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
  backgroundColor: "#1b1530",
  scene: [MenuScene, LobbyScene, WorldScene, RaceScene, ArenaScene],
};

new Phaser.Game(config);


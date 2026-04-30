import GameEngine from "./engine/GameEngine";
import Main from "./scenes/main";
import WanderScene from "./scenes/examples/WanderScene";
import InputScene from "./scenes/examples/InputScene";
import AvoidFollowScene from "./scenes/examples/AvoidFollowScene";
import UIScene from "./scenes/examples/UIScene";
import AvoidanceScene from "./scenes/examples/AvoidanceScene";
import FlowFieldScene from "./scenes/examples/FlowFieldScene";
import TilePlacementScene from "./scenes/prototype/TilePlacementScene";
import PathFindingScene from "./scenes/prototype/PathFindingScene";
import PathFollowingScene from "./scenes/prototype/PathFollowingScene";
import TileGenerationScene from "./scenes/prototype/TileGenerationScene";
import SwarmControlScene from "./scenes/prototype/SwarmControlScene";
import RandomScene from "./scenes/examples/RandomScene";
import UILayoutScene from "./scenes/prototype/UILayoutScene";
import MVPScene from "./scenes/mvp/MVPScene";
import GameScene from "./scenes/final/GameScene";
import MenuScene from "./scenes/final/MenuScene";

const game = new GameEngine();

game.init().then(() => game.start(MenuScene));

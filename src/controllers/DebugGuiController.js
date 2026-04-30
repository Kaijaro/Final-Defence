import Scene from "../engine/Scene";
import GUI from "lil-gui";
import MouseController from "./MouseController";
import { Tile, TileLevel } from "../scripts/maps/TileLevel";
import TilePlacementScene from "../scenes/prototype/TilePlacementScene";
import PathFindingScene from "../scenes/prototype/PathFindingScene";
import PathFollowingScene from "../scenes/prototype/PathFollowingScene";
import TileGenerationScene from "../scenes/prototype/TileGenerationScene";
import SwarmControlScene from "../scenes/prototype/SwarmControlScene";
import UILayoutScene from "../scenes/prototype/UILayoutScene";
import MVPScene from "../scenes/mvp/MVPScene";
import GameScene from "../scenes/final/GameScene";
import MenuScene from "../scenes/final/MenuScene";
import AvoidFollowScene from "../scenes/examples/AvoidFollowScene";
import FlowFieldScene from "../scenes/examples/FlowFieldScene";
import InputScene from "../scenes/examples/InputScene";
import WanderScene from "../scenes/examples/WanderScene";
import AvoidanceScene from "../scenes/examples/AvoidanceScene";
import RandomScene from "../scenes/examples/RandomScene";

/**
 * The whole file is used for debugging purposed and the lil-gui panel
 */

export class DebugRoot {
    controllers = new Set();

    /**
     *
     * @param {Scene} scene
     */
    constructor(scene) {
        this.gui = new GUI({ title: "Debugger" });
        this.scene = scene;
    }

    addController(controller) {
        this.controllers.add(controller);
    }

    update() {
        this.controllers.forEach((controller) => controller.updateDisplay());
    }
}

export class DebugPrototypeSceneSwitcher {
    state = {
        Scene: "Unknown",
    };

    scenes = [
        TilePlacementScene,
        PathFindingScene,
        PathFollowingScene,
        TileGenerationScene,
        SwarmControlScene,
        UILayoutScene,
        MVPScene,
        GameScene,
        MenuScene,
        AvoidFollowScene,
        FlowFieldScene,
        InputScene,
        WanderScene,
        AvoidanceScene,
        RandomScene,
    ];

    get sceneOptions() {
        return this.scenes.reduce((a, v) => {
            a[v.name] = v;
            return a;
        }, {});
    }

    /**
     *
     * @param {DebugRoot} root
     */
    constructor(root) {
        this.root = root;

        this.state.Scene = this.root.scene.__proto__.constructor.name;

        const controller = this.root.gui
            .add(this.state, "Scene", this.sceneOptions)
            .onChange((v) => {
                this.root.scene.gameEngine.setScene(v);
            });

        this.root.addController(controller);
    }

    update() {}
}

export class DebugReset {
    state = {
        Reload: () => {
            this.root.scene.gameEngine.setScene(
                this.root.scene.__proto__.constructor,
            );
        },
    };

    /**
     *
     * @param {DebugRoot} root
     */
    constructor(root) {
        this.root = root;
        this.root.addController(this.root.gui.add(this.state, "Reload"));
    }

    update() {}
}

export class DebugStats {
    state = {
        Cash: 0,
        BaseHealth: 100,
    };

    /**
     *
     * @param {DebugRoot} root
     */
    constructor(root) {
        this.root = root;

        const folder = this.root.gui.addFolder("Stats");
        this.root.addController(folder.add(this.state, "Cash"));
        this.root.addController(folder.add(this.state, "BaseHealth"));
    }

    update() {}
}

export class DebugWave {
    state = {
        Wave: 0,
        IsActivate: false,
        Time: 0,
        QueueSize: 0,
        CurrentRepeat: 0,
        WaveIndex: 0,
    };

    /**
     *
     * @param {DebugRoot} root
     */
    constructor(root) {
        this.root = root;

        const folder = this.root.gui.addFolder("Wave");
        this.root.addController(folder.add(this.state, "IsActivate"));
        this.root.addController(folder.add(this.state, "Wave"));
        this.root.addController(folder.add(this.state, "WaveIndex"));
        this.root.addController(folder.add(this.state, "CurrentRepeat"));
        this.root.addController(folder.add(this.state, "Time"));
        this.root.addController(folder.add(this.state, "QueueSize"));
    }

    update() {}
}

export class DebugMouseHit {
    state = {
        x: 0,
        y: 0,
    };

    /**
     *
     * @param {DebugRoot} root
     * @param {MouseController} mouseController
     */
    constructor(root, mouseController) {
        this.root = root;
        this.mouse = mouseController;

        const mouseFolder = this.root.gui.addFolder("Mouse");
        this.root.addController(mouseFolder.add(this.state, "x"));
        this.root.addController(mouseFolder.add(this.state, "y"));
    }

    update() {
        this.state.x = this.mouse.hit.x;
        this.state.y = this.mouse.hit.z;
    }
}

export class DebugTileHover {
    state = {
        walkable: false,
        valid: false,
        cost: 0,
        x: 0,
        y: 0,
    };

    onChanged = false;

    /** @type {Tile?} */
    tile = null;

    /**
     *
     * @param {DebugRoot} root
     * @param {MouseController} mouseController
     * @param {TileLevel} tileLevel
     *
     */
    constructor(root, mouseController, tileLevel) {
        this.root = root;
        this.mouse = mouseController;
        this.tiles = tileLevel;

        const tileFolder = this.root.gui.addFolder("Tile");
        this.root.addController(tileFolder.add(this.state, "walkable"));
        this.root.addController(tileFolder.add(this.state, "valid"));
        this.root.addController(tileFolder.add(this.state, "cost"));
        this.root.addController(tileFolder.add(this.state, "x"));
        this.root.addController(tileFolder.add(this.state, "y"));
    }

    update() {
        const hovered = this.tiles.getTileByWorld(this.mouse.hit);

        if (this.tile?.index !== hovered?.index) this.#onChanged(hovered);
        else this.onChanged = false;
    }

    /**
     *
     * @param {TileView?} hovered
     */
    #onChanged(hovered) {
        this.onChanged = true;

        this.tile = hovered;
        this.state.x = this.tile?.gridCoords?.x ?? 0;
        this.state.y = this.tile?.gridCoords?.y ?? 0;

        this.state.valid = Boolean(this.tile);
        this.state.walkable = this.tile?.isWalkable;
        this.state.cost = this.tile?.cost ?? 0;
    }
}

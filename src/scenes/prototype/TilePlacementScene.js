import MouseController from "../../controllers/MouseController";
import Level from "../../scripts/domain/Level";
import Scene from "../../engine/Scene";
import * as setup from "../../engine/setup";
import { DebugVisuals } from "../../js/debug/DebugVisuals";
import RenderSystem from "../../systems/RenderSystem";
import * as THREE from "three";
import GUI from "lil-gui";
import { OrbitControls } from "three/examples/jsm/Addons.js";
import { TileLevel } from "../../scripts/maps/TileLevel";
import { MeshHighlight } from "../../ecs/Components";
import HighlightController from "../../controllers/HighlightController";
import {
    DebugMouseHit,
    DebugPrototypeSceneSwitcher,
    DebugReset,
    DebugRoot,
    DebugTileHover,
} from "../../controllers/DebugGuiController";
import TileRenderer from "../../scripts/maps/TileLevelRenderer";

export default class TilePlacementScene extends Scene {
    #config = {
        gridSpan: 10,
    };

    onStart() {
        this.tileLevel = new TileLevel(this.world);
        this.highlighter = new HighlightController(this.world);

        this.createLights();
        this.loadSystems();
        this.loadDebuggers();
    }

    onRemove() {
        this.guiRoot.gui.destroy();
    }

    createLights() {
        const light = new THREE.DirectionalLight(0xffffff, 1);
        light.position.set(5, 5, 5);
        this.scene.add(light);

        const ambient = new THREE.AmbientLight(0xffffff, 0.3);
        this.scene.add(ambient);
    }

    loadDebuggers() {
        this.guiRoot = this.addSystem(new DebugRoot(this));
        new DebugPrototypeSceneSwitcher(this.guiRoot);
        new DebugReset(this.guiRoot);
        this.addSystem(new DebugMouseHit(this.guiRoot, this.mouse));
        this.debugTileHit = this.addSystem(
            new DebugTileHover(this.guiRoot, this.mouse, this.tileLevel),
        );
    }

    loadSystems() {
        this.mouse = this.addSystem(
            new MouseController(this.inputManager, this.camera),
            true,
        );

        this.debugger = new DebugVisuals(this.scene);

        this.systems.push(new RenderSystem(this.world, this.scene));
        const axesHelper = new THREE.AxesHelper(100);
        this.scene.add(axesHelper);

        new OrbitControls(this.camera, this.renderer.domElement);
        this.tileLevel.generateGrid(
            1 - this.#config.gridSpan,
            this.#config.gridSpan,
            1 - this.#config.gridSpan,
            this.#config.gridSpan,
        );
        this.tileRenderer = new TileRenderer(this.tileLevel, this.scene);
        this.tileRenderer.build();
    }

    update(dt) {
        if (this.debugTileHit.onChanged) {
            this.highlighter.highlightSingle(this.debugTileHit.tile?.entity);
        }

        if (this.mouse.lmb.onStart && this.debugTileHit.tile) {
            this.tileLevel.addSampleOccupant(this.debugTileHit.tile.index);
        }

        if (this.mouse.rmb.onStart && this.debugTileHit.tile) {
            this.debugTileHit.tile.occupants.forEach((o) => o.delete());
            this.debugTileHit.tile.occupants.clear();
        }
    }
}

import MouseController from "../../controllers/MouseController";
import Scene from "../../engine/Scene";
import { DebugVisuals } from "../../js/debug/DebugVisuals";
import RenderSystem from "../../systems/RenderSystem";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/Addons.js";
import { TileLevel } from "../../scripts/maps/TileLevel";
import HighlightController from "../../controllers/HighlightController";
import {
    DebugMouseHit,
    DebugPrototypeSceneSwitcher,
    DebugReset,
    DebugRoot,
    DebugTileHover,
} from "../../controllers/DebugGuiController";
import { Mesh, MeshHighlight } from "../../ecs/Components";
import { AStar } from "../../scripts/pathfinding/Astar";
import { randFloat } from "three/src/math/MathUtils.js";
import TileRenderer from "../../scripts/maps/TileLevelRenderer";

export default class PathFindingScene extends Scene {
    onStart() {
        this.tileLevel = new TileLevel(this.world);
        this.highlighter = new HighlightController(this.world);

        this.createLights();
        this.loadSystems();
        this.loadDebuggers();
        this.initPathfinding();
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

        const randomWalls = [];

        this.tileLevel.generateGrid(-9, 10, -9, 10, (coords, position) => {
            const builder = this.tileLevel.defaultBuilder(coords, position);

            builder.add(new MeshHighlight({ opacity: 0.75, visible: false }));

            if (randFloat(0, 1) < 0.3) {
                randomWalls.push(coords);
            }

            return builder;
        });

        randomWalls.forEach((coord) =>
            this.tileLevel.addSampleOccupant(coord.toKey()),
        );

        this.tileRenderer = new TileRenderer(this.tileLevel, this.scene);
        this.tileRenderer.build();
    }

    initPathfinding() {
        this.start = this.tileLevel.getRandomTile(true);
        this.start.entity.get(Mesh).setColor("red");

        this.end = this.tileLevel.getRandomTile(true);
        this.end.entity.get(Mesh).setColor("yellow");

        this.astar = new AStar(AStar.manhattan);
        this.computePath();
    }

    update(dt) {
        if (this.mouse.lmb.onStart && this.debugTileHit.tile) {
            this.tileLevel.addSampleOccupant(this.debugTileHit.tile.index);
            this.computePath();
        }

        if (this.mouse.rmb.onStart && this.debugTileHit.tile) {
            this.debugTileHit.tile.occupants.forEach((o) => o.delete());
            this.debugTileHit.tile.occupants.clear();
            this.computePath();
        }
    }

    computePath() {
        this.highlighter.clearHighlights();
        const path = this.astar.findPath(this.start, this.end, this.tileLevel);
        path.forEach((tile) => this.highlighter.highlight(tile.entity));
    }
}

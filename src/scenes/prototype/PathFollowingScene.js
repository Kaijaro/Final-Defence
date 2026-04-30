import MouseController from "../../controllers/MouseController";
import Scene from "../../engine/Scene";
import { DebugVisuals } from "../../js/debug/DebugVisuals";
import RenderSystem from "../../systems/RenderSystem";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/Addons.js";
import { ObstructionComp, TileLevel } from "../../scripts/maps/TileLevel";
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
import EntityBuilder from "../../scripts/entities/EntityBuilder";
import { PathFollow, Separate } from "../../scripts/behaviors/AIComponents";
import Path from "../../scripts/pathfinding/Path";
import PathFollowSystem from "../../systems/PathFollowSystem";
import DynamicsSystem from "../../systems/DynamicsSystem";
import TileRenderer from "../../scripts/maps/TileLevelRenderer";
import AISystem from "../../systems/AISystem";

export default class PathFollowingScene extends Scene {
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
        this.addSystem(new AISystem(this.world, this.debugger));

        this.addSystem(new PathFollowSystem(this.world));

        this.addSystem(new DynamicsSystem(this.world));

        this.systems.push(new RenderSystem(this.world, this.scene));
        const axesHelper = new THREE.AxesHelper(100);
        this.scene.add(axesHelper);

        new OrbitControls(this.camera, this.renderer.domElement);

        this.tileLevel.generateGrid(-9, 10, -9, 10);
        this.tileRenderer = new TileRenderer(this.tileLevel, this.scene);
        this.tileRenderer.build();
    }

    initPathfinding() {
        this.start = this.tileLevel.getRandomTile(true);
        this.start.entity.get(Mesh).setColor("red");

        this.end = this.tileLevel.getRandomTile(true);
        this.end.entity.get(Mesh).setColor("yellow");

        this.astar = new AStar(AStar.manhattan);
        this.path = this.astar.emptyPath;

        this.computePath();

        this.actor = new EntityBuilder(this.world)
            .createDynamic({
                position: this.start.position
                    .clone()
                    .add(new THREE.Vector3(0, 1, 0)),
                friction: 0.9,
                maxForce: 80,
                topSpeed: 100,
            })
            .add(new PathFollow(this.path))
            .add(new Separate().add(ObstructionComp, 1))
            .build();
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
        this.path.copy(
            this.astar.findPath(this.start, this.end, this.tileLevel),
        );
        this.path.forEach((tile) => this.highlighter.highlight(tile.entity));
    }
}

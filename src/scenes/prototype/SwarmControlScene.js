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
import EntityBuilder from "../../scripts/entities/EntityBuilder";
import { Wander } from "../../scripts/behaviors/AIComponents";
import DynamicsSystem from "../../systems/DynamicsSystem";
import AISystem from "../../systems/AISystem";
import LevelWrapper from "../../systems/LevelWrapper";
import UnitController from "../../controllers/UnitController";
import { randFloat } from "three/src/math/MathUtils.js";
import PathFollowSystem from "../../systems/PathFollowSystem";
import {
    AttackSystem,
    HealthSystem,
    TargetSystem,
} from "../../systems/CombatSystems";
import LookAtSystem from "../../systems/LookAtSystem";
import CollisionDetection from "../../systems/CollisionDetection";
import PlayerController from "../../controllers/PlayerController";

export default class SwarmControlScene extends Scene {
    #config = {
        gridSpan: 20,
    };

    onStart() {
        this.tileLevel = new TileLevel(this.world);
        this.highlighter = new HighlightController(this.world);
        this.level = new Level({
            width: 2 * this.#config.gridSpan - 1,
            depth: 2 * this.#config.gridSpan - 1,
        });

        this.unitController = this.addSystem(
            new UnitController(this.world, this.tileLevel),
            true,
        );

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
        this.addSystem(new AISystem(this.world));

        this.addSystem(new PathFollowSystem(this.world));
        this.addSystem(new DynamicsSystem(this.world));
        this.addSystem(new CollisionDetection(this.world, this.tileLevel));

        this.addSystem(new TargetSystem(this.world));
        this.addSystem(new AttackSystem(this.world));
        this.addSystem(new HealthSystem(this.world));

        this.addSystem(new LevelWrapper(this.world, this.level));
        this.addSystem(new LookAtSystem(this.world));
        this.systems.push(new RenderSystem(this.world, this.scene));
        const axesHelper = new THREE.AxesHelper(100);
        this.scene.add(axesHelper);

        new OrbitControls(this.camera, this.renderer.domElement);
        const randomWalls = [];
        this.tileLevel.generateGrid(
            1 - this.#config.gridSpan,
            this.#config.gridSpan,
            1 - this.#config.gridSpan,
            this.#config.gridSpan,
            (coords, position) => {
                const builder = this.tileLevel.defaultBuilder(coords, position);

                if (randFloat(0, 1) < 0.15) {
                    randomWalls.push(coords);
                }

                return builder;
            },
        );

        randomWalls.forEach((coord) =>
            this.tileLevel.addSampleOccupant(coord.toKey()),
        );

        this.tileRenderer = new TileRenderer(this.tileLevel, this.scene);
        this.tileRenderer.build();

        this.placeTile = this.inputManager.bindKey("p", "placeTile");
        this.removeTile = this.inputManager.bindKey("o", "removeTile");

        this.playerCtrl = this.addSystem(
            new PlayerController(
                PlayerController.createPlayer(this.tileLevel, this.world),
                this.inputManager,
            ),
            true,
        );
    }

    update(dt) {
        if (this.debugTileHit.onChanged) {
            this.highlighter.highlightSingle(this.debugTileHit.tile?.entity);
        }

        if (this.mouse.lmb.onStart && this.debugTileHit.tile) {
            this.unitController.spawnUnitAt(this.mouse.hit);
        }

        if (this.mouse.rmb.onStart && this.debugTileHit.tile) {
            this.unitController.moveUnitsTo(this.mouse.hit);
        }

        if (this.mouse.mmb.onStart && this.debugTileHit.tile) {
            this.unitController.spawnEnemyAt(this.mouse.hit);
        }

        if (this.placeTile.onStart && this.debugTileHit.tile) {
            this.tileLevel.addSampleOccupant(this.debugTileHit.tile.index);
        }

        if (this.removeTile.onStart && this.debugTileHit.tile) {
            this.debugTileHit.tile.occupants.forEach((o) => o.delete());
            this.debugTileHit.tile.occupants.clear();
        }
    }
}

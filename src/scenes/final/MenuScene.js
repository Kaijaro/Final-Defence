import MouseController from "../../controllers/MouseController";
import Scene from "../../engine/Scene";
import { DebugVisuals } from "../../js/debug/DebugVisuals";
import RenderSystem, { WorldSpaceTextSystem } from "../../systems/RenderSystem";
import * as THREE from "three";
import { CSS2DRenderer, OrbitControls } from "three/examples/jsm/Addons.js";
import {
    GridCoords,
    ObstructionComp,
    TileComp,
    TileLevel,
} from "../../scripts/maps/TileLevel";
import HighlightController from "../../controllers/HighlightController";
import { Perlin } from "../../js/pcg/Perlin";
import TileRenderer, {
    TileRendererComponent,
} from "../../scripts/maps/TileLevelRenderer";
import {
    BoundingBox2D,
    Mesh,
    Renderable,
    Transform,
} from "../../ecs/Components";
import {
    Base,
    EnemyUnit,
    FriendlyUnit,
    Health,
    Spawner,
} from "../../scripts/behaviors/UnitComponents";
import SpawnerSystem from "../../systems/SpawnerSystem";
import PathFollowSystem from "../../systems/PathFollowSystem";
import DynamicsSystem from "../../systems/DynamicsSystem";
import AISystem from "../../systems/AISystem";
import TileEffectsSystem from "../../systems/TileEffectsSystem";
import {
    AttackSystem,
    AttackVisualizerSystem,
    HealthBarSystem,
    HealthSystem,
    TargetSystem,
} from "../../systems/CombatSystems";
import LookAtSystem from "../../systems/LookAtSystem";
import { EntityBehaviourSystem } from "../../systems/EntityBehaviourSystem";
import LifespanSystem from "../../systems/LifeSpanSystem";
import { EntityLabel } from "../../scripts/ui/world/EntityLabel";
import Economy, { EconomySource } from "../../scripts/domain/Economy";
import PlacementUI from "../../scripts/ui/screen/PlacementUI";
import { MenuWaveSystem, SampleWaveSystem } from "../../scripts/domain/Wave";
import TerrainSetup from "../../scripts/maps/TerrainSetup";
import MenuScreenUI from "../../scripts/ui/screen/MenuScreenUI";
import GameScene from "./GameScene";

export default class MenuScene extends Scene {
    onStart() {
        this.tileLevel = new TileLevel(this.world);

        this.createLights();
        this.loadSystems();

        this.menuUI = new MenuScreenUI(() => {
            this.gameEngine.setScene(GameScene);
        });

        const terrainSetup = new TerrainSetup(this.tileLevel, this.scene);
        this.scene.add(terrainSetup.createSky());

        // Manually setting up menu terrain config
        terrainSetup.config.enemyTowers = [
            new GridCoords(5, -25),
            new GridCoords(-5, -25),
            new GridCoords(-15, -35),
            new GridCoords(15, -35),
            new GridCoords(10, -20),
            new GridCoords(-10, -20),
            new GridCoords(-15, -25),
            new GridCoords(15, -25),
        ];

        terrainSetup.config.friendlyTowers =
            terrainSetup.config.enemyTowers.map(
                (c) => new GridCoords(c.x, -c.y),
            );

        terrainSetup.generate();

        // Converts friendly bases into spawners
        for (const e of Array.from(
            this.world.queryByComponents(Base, FriendlyUnit),
        )) {
            e.add(new Spawner({ target: [EnemyUnit, Base] }));
        }
    }

    createLights() {
        const light = new THREE.DirectionalLight(0xffffff, 2);
        light.position.set(5, 5, 5);
        this.scene.add(light);

        const ambient = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambient);
    }

    loadSystems() {
        // Camera Positioning

        this.camera.position.set(22, 4, 20);
        this.camera.rotateX(Math.PI / 2);
        this.camera.rotateY(Math.PI / 3.3);
        this.camera.rotateX(-Math.PI / 5);

        // World-space Label Rendering
        this.labelRenderer = new CSS2DRenderer();
        this.labelRenderer.setSize(window.innerWidth, window.innerHeight);
        document.body.appendChild(this.labelRenderer.domElement);

        this.labelRenderer.domElement.style.position = "absolute";
        this.labelRenderer.domElement.style.top = "0px";
        this.labelRenderer.domElement.style.pointerEvents = "none";

        this.waveSystem = new MenuWaveSystem();

        // Systems

        this.addSystem(new EntityBehaviourSystem(this.world, this.tileLevel));
        this.addSystem(new AISystem(this.world));
        this.addSystem(new PathFollowSystem(this.world));
        this.addSystem(new DynamicsSystem(this.world));
        this.addSystem(new TileEffectsSystem(this.world, this.tileLevel));
        this.addSystem(new TargetSystem(this.world));
        this.addSystem(new AttackSystem(this.world));
        this.addSystem(new HealthSystem(this.world));
        this.addSystem(new AttackVisualizerSystem(this.world));
        this.addSystem(new LifespanSystem(this.world));
        this.addSystem(new LookAtSystem(this.world));
        this.addSystem(
            new SpawnerSystem(this.world, this.tileLevel, this.waveSystem),
        );
        this.addSystem(new RenderSystem(this.world, this.scene));
    }

    update(dt) {
        this.labelRenderer.render(this.scene, this.camera);
    }
}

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
import {
    DebugMouseHit,
    DebugPrototypeSceneSwitcher,
    DebugReset,
    DebugRoot,
    DebugStats,
    DebugTileHover,
    DebugWave,
} from "../../controllers/DebugGuiController";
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
import UnitController from "../../controllers/UnitController";
import LookAtSystem from "../../systems/LookAtSystem";
import { EntityBehaviourSystem } from "../../systems/EntityBehaviourSystem";
import LifespanSystem from "../../systems/LifeSpanSystem";
import { EntityLabel } from "../../scripts/ui/world/EntityLabel";
import Economy, { EconomySource } from "../../scripts/domain/Economy";
import EconomySystem from "../../systems/EconomySystem";
import PlacementController from "../../controllers/PlacementController";
import PlacementUI from "../../scripts/ui/screen/PlacementUI";
import { SampleWaveSystem } from "../../scripts/domain/Wave";

class BaseStruct {
    static types = Object.freeze({
        enemy: Symbol("enemy"),
        friendly: Symbol("friendly"),
    });
    constructor({
        size = 3,
        height = 1,
        origin = new GridCoords(0, 0),
        smooth = 0.05,
        type = BaseStruct.types.enemy,
    } = {}) {
        this.size = size;
        this.height = height;
        this.origin = origin;
        this.smooth = smooth;
        this.type = type;
    }
}

export default class MVPScene extends Scene {
    #config = {
        grid: {
            width: 25,
            length: 50,
        },
        friendlyBase: new BaseStruct({
            origin: new GridCoords(0, 30),
            type: BaseStruct.types.friendly,
        }),
        enemyBase: new BaseStruct({ origin: new GridCoords(0, -30) }),
        noise: {
            smoothness: 0.1,
            detail: 3,
            roughness: 0.5,
            growth: 2,
        },
    };

    onStart() {
        this.tileLevel = new TileLevel(this.world);
        this.highlighter = new HighlightController(this.world);

        this.perlin = new Perlin(
            Math.max(this.#config.grid.length, this.#config.grid.width) * 2 + 1,
        );

        this.createLights();
        this.loadSystems();
        this.loadDebuggers();
        this.loadTerrain();
    }

    onRemove() {
        this.guiRoot.gui.destroy();
    }

    createLights() {
        const light = new THREE.DirectionalLight(0xffffff, 2);
        light.position.set(5, 5, 5);
        this.scene.add(light);

        const ambient = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambient);

        this.scene.add(this.createSky());
    }

    loadSystems() {
        // Label Rendering
        this.labelRenderer = new CSS2DRenderer();
        this.labelRenderer.setSize(window.innerWidth, window.innerHeight);
        document.body.appendChild(this.labelRenderer.domElement);

        this.labelRenderer.domElement.style.position = "absolute";
        this.labelRenderer.domElement.style.top = "0px";
        this.labelRenderer.domElement.style.pointerEvents = "none";

        this.economy = new Economy();
        this.waveSystem = new SampleWaveSystem();

        this.placementUI = new PlacementUI(this.UIManager.root);

        // Controllers

        this.mouse = this.addSystem(
            new MouseController(this.inputManager, this.camera),
            true,
        );

        this.unitController = this.addSystem(
            new UnitController(this.world, this.tileLevel),
            true,
        );

        this.placementController = this.addSystem(
            new PlacementController(
                this.world,
                this.mouse,
                this.inputManager,
                this.economy,
                this.tileLevel,
            ),
        );

        this.debugger = new DebugVisuals(this.scene);

        // ECS Systems

        this.addSystem(new EconomySystem(this.world, this.economy));

        this.addSystem(new EntityBehaviourSystem(this.world, this.tileLevel));
        this.addSystem(new AISystem(this.world));
        this.addSystem(new PathFollowSystem(this.world));
        this.addSystem(new DynamicsSystem(this.world));
        this.addSystem(new TileEffectsSystem(this.world, this.tileLevel));
        //this.addSystem(new CollisionDetection(this.world, this.tileLevel));
        this.addSystem(new TargetSystem(this.world));
        this.addSystem(new AttackSystem(this.world));
        this.addSystem(new HealthSystem(this.world));
        this.addSystem(new AttackVisualizerSystem(this.world));
        this.addSystem(new LifespanSystem(this.world));

        //this.addSystem(new LevelWrapper(this.world, this.level));
        this.addSystem(new LookAtSystem(this.world));
        this.addSystem(
            new SpawnerSystem(this.world, this.tileLevel, this.waveSystem),
        );
        this.addSystem(new RenderSystem(this.world, this.scene));

        this.textSystem = this.addSystem(
            new WorldSpaceTextSystem(this.world, this.camera, this.scene),
        );

        this.healthBarSystem = this.addSystem(
            new HealthBarSystem(this.world, this.camera, this.scene),
        );

        new OrbitControls(this.camera, this.renderer.domElement);

        this.binds = {
            placeTile: this.inputManager.bindKey("p", "placeTile"),
            spawnUnit: this.inputManager.bindKey("f", "spawnUnit"),
            controlUnit: this.inputManager.bindKey("q", "controlUnit"),
        };
    }

    loadDebuggers() {
        this.guiRoot = this.addSystem(new DebugRoot(this));
        new DebugPrototypeSceneSwitcher(this.guiRoot);
        new DebugReset(this.guiRoot);

        this.debugTileHit = this.addSystem(
            new DebugTileHover(this.guiRoot, this.mouse, this.tileLevel),
        );

        this.stats = new DebugStats(this.guiRoot);
        this.debugWave = new DebugWave(this.guiRoot);
    }

    #squareDistance(c1, c2) {
        const dx = Math.abs(c1.x - c2.x);
        const dy = Math.abs(c1.y - c2.y);

        return Math.max(dx, dy);
    }

    createSky() {
        const geometry = new THREE.SphereGeometry(500, 64, 64);
        geometry.scale(-1, 1, 1);

        const material = new THREE.ShaderMaterial({
            uniforms: {
                SKY_UPPER: { value: new THREE.Vector4(0.7, 0.8, 1, 1) },
                SKY_LOWER: { value: new THREE.Vector4(1, 0.85, 1, 1) },
            },

            vertexShader: /* glsl */ `
            varying vec2 vUv;

            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);             
            }
        `,

            fragmentShader: /* glsl */ `
            precision mediump float;

            varying vec2 vUv;
            uniform vec4 SKY_LOWER;
            uniform vec4 SKY_UPPER;

            void main() {
                gl_FragColor = mix(SKY_LOWER, SKY_UPPER, vUv.y);
            }
        `,
        });

        return new THREE.Mesh(geometry, material);
    }

    loadTerrain() {
        this.tileLevel.generateGrid(
            1 - this.#config.grid.length,
            this.#config.grid.length,
            1 - this.#config.grid.width,
            this.#config.grid.width,
            (coords, position) => {
                const builder = this.tileLevel.defaultBuilder(coords, position);
                const nx = coords.x + this.#config.grid.width;
                const ny = coords.y + this.#config.grid.length;

                let value = this.perlin.octaveNoise(
                    nx,
                    ny,
                    this.#config.noise.smoothness,
                    this.#config.noise.detail,
                    this.#config.noise.roughness,
                    this.#config.noise.growth,
                );

                const comp = builder.get(TileRendererComponent);
                let color;
                let height = 1;
                let cost = 1;
                if (value < 0.4) {
                    color = new THREE.Color("#2fa1ff");
                    height = 0.5;
                    cost = 5;
                } else if (value < 0.5) {
                    color = new THREE.Color("#308516");
                } else if (value < 0.7) {
                    color = new THREE.Color("#0c4700");
                    height = 1 + (value - 0.5) * 2;
                    cost = 2;
                } else {
                    color = new THREE.Color("#d3d3d3");
                    height = 1.4;
                    cost = 2;
                }

                for (const base of [
                    this.#config.friendlyBase,
                    this.#config.enemyBase,
                ]) {
                    const diff = this.#squareDistance(coords, base.origin);

                    if (diff < base.size) {
                        value = base.height;
                    } else {
                        const transition = (diff - base.size) * base.smooth;
                        const tMax = base.height + transition;
                        const tMin = base.height - transition;

                        if (tMax < height) {
                            height = tMax;
                        }
                        if (tMin > height) {
                            height = tMin;
                        }
                    }

                    if (diff < base.size) {
                        cost = 1;
                        height = base.height;
                        switch (base.type) {
                            case BaseStruct.types.friendly:
                                color = new THREE.Color("#9c5fff");

                                break;
                            case BaseStruct.types.enemy:
                                color = new THREE.Color("#f86641");
                                break;
                        }
                    }
                }

                comp.color = color;
                comp.setHeight(height);

                builder.add(new TileComp({ cost }));

                return builder;
            },
        );

        this.baseFriendly = this.tileLevel.addOccupant(
            this.#config.friendlyBase.origin.toKey(),
            (tile, builder, position) => {
                builder.add(new Renderable());
                builder.add(new Transform({ position }));
                builder.add(
                    new Mesh({
                        geometry: new THREE.BoxGeometry(
                            this.tileLevel.gridSize,
                            1,
                            this.tileLevel.gridSize,
                        ),
                        color: new THREE.Color("#2e0a68"),
                    }),
                );

                builder.add(new ObstructionComp());
                builder.add(
                    new BoundingBox2D({
                        sizeX: this.tileLevel.gridSize,
                        sizeZ: this.tileLevel.gridSize,
                    }),
                );
                builder.add(new Base());
                builder.add(new Health({ max: 100 }));
                builder.add(new FriendlyUnit());
                builder.add(new EntityLabel("Defend"));
                builder.add(
                    new EconomySource({
                        cashPerInterval: 25,
                        intervalInSeconds: 2,
                    }),
                );
                return builder;
            },
        );

        this.baseEnemy = this.tileLevel.addOccupant(
            this.#config.enemyBase.origin.toKey(),
            (tile, builder, position) => {
                builder.add(new Renderable());
                builder.add(new Transform({ position }));
                builder.add(
                    new Mesh({
                        geometry: new THREE.BoxGeometry(
                            this.tileLevel.gridSize,
                            1,
                            this.tileLevel.gridSize,
                        ),
                        color: new THREE.Color("#851b1b"),
                    }),
                );

                builder.add(new ObstructionComp());
                builder.add(
                    new BoundingBox2D({
                        sizeX: this.tileLevel.gridSize,
                        sizeZ: this.tileLevel.gridSize,
                    }),
                );
                builder.add(new Base());
                builder.add(new Health({ max: 100 }));
                builder.add(new EnemyUnit());
                builder.add(new Spawner());
                builder.add(new EntityLabel("Attack"));

                return builder;
            },
        );

        this.tileRenderer = new TileRenderer(this.tileLevel, this.scene);
        this.tileRenderer.build();
    }

    update(dt) {
        // Sync Debug values
        this.stats.state.Cash = this.economy.cash;

        this.stats.state.BaseHealth = this.baseFriendly.exists
            ? this.baseFriendly.get(Health).current
            : 0;

        this.debugWave.state.Wave = this.waveSystem.currentWave;
        this.debugWave.state.IsActivate = Boolean(this.waveSystem.activeWave);
        this.debugWave.state.Time =
            Math.round(this.waveSystem.activeWave?.time * 10) / 10;
        this.debugWave.state.QueueSize =
            this.waveSystem.activeWave.spawnQueue?.length;

        // Death condition
        if (!this.baseFriendly.exists) {
            this.gameEngine.setScene(MVPScene);
        }

        // if (this.debugTileHit.onChanged) {
        //     this.highlighter.highlightSingle(this.debugTileHit.tile?.entity);
        // }

        if (this.binds.spawnUnit.onStart && this.debugTileHit.tile) {
            const baseTile = this.tileLevel.getTileByEntity(this.baseFriendly);

            const distance = this.#squareDistance(
                baseTile.gridCoords,
                this.debugTileHit.tile.gridCoords,
            );
            if (distance < 3) {
                if (this.economy.cash >= 100) {
                    this.economy.cash -= 100;
                    this.unitController.spawnUnitAt(this.mouse.hit);
                }
            }
        }

        if (this.binds.placeTile.onStart && this.debugTileHit.tile) {
            const baseTile = this.tileLevel.getTileByEntity(this.baseFriendly);

            const distance = this.#squareDistance(
                baseTile.gridCoords,
                this.debugTileHit.tile.gridCoords,
            );
            if (distance < 1000 && distance >= 3) {
                if (this.economy.cash >= 100) {
                    this.economy.cash -= 100;
                    this.unitController.spawnTowerAt(this.mouse.hit);
                }
            }
        }

        if (this.binds.controlUnit.onStart && this.debugTileHit.tile) {
            this.unitController.moveUnitsTo(this.mouse.hit);
        }

        this.labelRenderer.render(this.scene, this.camera);

        this.placementUI.update({
            selectedSlot: this.placementController.selectedSlot,
            mode: this.placementController.fsm.state.__proto__.constructor.name,
        });
    }

    clean() {
        super.clean();

        this.healthBarSystem.cache.forEach((v) => v.dispose());
        this.healthBarSystem.cache.clear();

        this.textSystem.cache.forEach((v) => v.dispose());
        this.textSystem.cache.clear();
    }
}

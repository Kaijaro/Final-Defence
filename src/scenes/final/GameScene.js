import MouseController from "../../controllers/MouseController";
import Scene from "../../engine/Scene";
import { DebugVisuals } from "../../js/debug/DebugVisuals";
import RenderSystem, { WorldSpaceTextSystem } from "../../systems/RenderSystem";
import * as THREE from "three";
import { CSS2DRenderer, OrbitControls } from "three/examples/jsm/Addons.js";
import { TileLevel } from "../../scripts/maps/TileLevel";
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
import { CursorTag, Lifespan, Transform } from "../../ecs/Components";
import {
	Base,
	EnemyUnit,
	FriendlyUnit,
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
import { SampleWaveSystem } from "../../scripts/domain/Wave";
import TerrainSetup from "../../scripts/maps/TerrainSetup";
import { LevelBounder } from "../../systems/LevelWrapper";
import EndScreenUI from "../../scripts/ui/screen/EndScreenUI";
import MenuScene from "./MenuScene";
import EntityBuilder from "../../scripts/entities/EntityBuilder";
import CashUI from "../../scripts/ui/screen/CashUI";

/**
 * builds the base scene and registers behaviours by what controllers and systems to use
 */
export default class GameScene extends Scene {
	// Game ended flag
	ended = false;

	onStart() {
		// Represents the grid world
		this.tileLevel = new TileLevel(this.world);

		// Provides highlighting function
		this.highlighter = new HighlightController(this.world);

		// Helper for making terrain
		this.terrain = new TerrainSetup(this.tileLevel, this.scene);

		// Provides the world-space UI on the mouse hit location
		this.cursor = new EntityBuilder(this.world)
			.add(new Transform())
			.add(new EntityLabel("Cursor", { opacity: 0.75 }))
			.add(new CursorTag())
			.build();

		this.createLights();
		this.loadSystems();
		this.loadDebuggers();

		this.scene.add(this.terrain.createSky());

		// Builds the terrain and adds predefined bases and enemy turrets
		this.terrain.generate();

		// end screen ui registering with it's menu and retry selection callbacks
		this.endScreenUI = new EndScreenUI(
			() => {
				this.gameEngine.setScene(MenuScene);
			},
			() => {
				this.gameEngine.setScene(GameScene);
			},
		);
	}

	onRemove() {
		// Prevents gui duplication
		this.guiRoot.gui.destroy();
	}

	createLights() {
		const light = new THREE.DirectionalLight(0xffffff, 2);
		light.position.set(5, 5, 5);
		this.scene.add(light);

		const ambient = new THREE.AmbientLight(0xffffff, 0.5);
		this.scene.add(ambient);
	}

	loadSystems() {
		// Label Rendering
		this.labelRenderer = new CSS2DRenderer();
		this.labelRenderer.setSize(window.innerWidth, window.innerHeight);
		document.body.appendChild(this.labelRenderer.domElement);

		this.labelRenderer.domElement.style.position = "absolute";
		this.labelRenderer.domElement.style.top = "0px";
		this.labelRenderer.domElement.style.pointerEvents = "none";

		// Holds the current cash data
		// Economy generation is done through the economy source
		// Components driven by the economy system
		this.economy = new Economy({ initialCash: 1500 });

		// Holds the pattern for how waves will spawn
		this.waveSystem = new SampleWaveSystem();

		// Bottom left ui for cash
		this.cashUI = new CashUI(this.UIManager.root);

		// Controller for the mouse that also gets the mouse hit location
		// each frame on the y=0 plane
		this.mouse = this.addSystem(
			new MouseController(this.inputManager, this.camera),
			true,
		);

		// This just used for the unit command functionality
		this.unitController = this.addSystem(
			new UnitController(this.world, this.tileLevel),
			true,
		);

		// Controller for the selection state, placing towers
		// and changing cursor text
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

		// Drives economy sources
		this.addSystem(new EconomySystem(this.world, this.economy));

		// Added the FSM to units
		this.addSystem(new EntityBehaviourSystem(this.world, this.tileLevel));

		// Drives basic component-based path following behaviours
		this.addSystem(new AISystem(this.world));

		// Path following functionality when given a path (Reynold's)
		this.addSystem(new PathFollowSystem(this.world));

		// Dynamics update as seen from the course
		this.addSystem(new DynamicsSystem(this.world));

		// Keeps units on the ground and applies slowness when on high-cost tiles
		this.addSystem(new TileEffectsSystem(this.world, this.tileLevel));

		// Finds when entities are in range of each other
		this.addSystem(new TargetSystem(this.world));

		// Drives attacks and cooldown calculations when a target is found
		this.addSystem(new AttackSystem(this.world));

		// Drives unit death
		this.addSystem(new HealthSystem(this.world));

		// Bullet effects from attacks
		this.addSystem(new AttackVisualizerSystem(this.world));

		// Drives temporary components
		this.addSystem(new LifespanSystem(this.world));

		// Keeps entities on the grid without wrap-around
		this.addSystem(
			new LevelBounder(
				this.world,
				-this.terrain.width,
				this.terrain.width,
				-this.terrain.depth,
				this.terrain.depth,
				1,
			),
		);

		// Pivots towers to look at their target around a set pivot point
		this.addSystem(new LookAtSystem(this.world));

		// Enemy Spawning logic
		this.addSystem(
			new SpawnerSystem(this.world, this.tileLevel, this.waveSystem),
		);

		// Rendering logic
		this.addSystem(new RenderSystem(this.world, this.scene));

		// Renders labels seen in the world
		this.textSystem = this.addSystem(
			new WorldSpaceTextSystem(this.world, this.camera, this.scene),
		);

		// Renders health bars seen in the world
		this.healthBarSystem = this.addSystem(
			new HealthBarSystem(this.world, this.camera, this.scene),
		);

		const controls = new OrbitControls(
			this.camera,
			this.renderer.domElement,
		);

		// Camera position init
		this.camera.position.set(0, 10, 45);
		controls.target = new THREE.Vector3(0, 0, 30);
		this.camera.lookAt(controls.target);

		// Key binds
		this.binds = {
			controlUnit: this.inputManager.bindKey("q", "controlUnit"),
		};
	}

	loadDebuggers() {
		// Root debug object
		this.guiRoot = this.addSystem(new DebugRoot(this));
		this.guiRoot.gui.close();

		// allows for scene switching
		new DebugPrototypeSceneSwitcher(this.guiRoot);

		// allows for scene reloading
		new DebugReset(this.guiRoot);

		// Show mouse hit location
		this.addSystem(new DebugMouseHit(this.guiRoot, this.mouse));

		// Shows tile information
		this.debugTileHit = this.addSystem(
			new DebugTileHover(this.guiRoot, this.mouse, this.tileLevel),
		);

		// Shows cash information
		this.stats = new DebugStats(this.guiRoot);

		// Shows wave state
		this.debugWave = new DebugWave(this.guiRoot);
	}

	update(dt) {
		// Sync Debug values
		this.stats.state.Cash = this.economy.cash;

		this.debugWave.state.Wave = this.waveSystem.currentWave;
		this.debugWave.state.IsActivate = Boolean(this.waveSystem.activeWave);
		this.debugWave.state.Time =
			Math.round(this.waveSystem.activeWave?.time * 10) / 10;
		this.debugWave.state.QueueSize =
			this.waveSystem.activeWave.spawnQueue?.length;
		this.debugWave.state.CurrentRepeat = this.waveSystem.currentRepeat;
		this.debugWave.state.WaveIndex = this.waveSystem.currentWaveIndex;

		// Win Condition
		if (!this.ended) {
			const enemyBases = this.world.queryByComponents(EnemyUnit, Base);
			const friendlyBases = this.world.queryByComponents(
				FriendlyUnit,
				Base,
			);

			if (Array.from(enemyBases).length === 0) {
				this.ended = true;
				this.endScreenUI.showWin();
			} else if (Array.from(friendlyBases).length === 0) {
				this.ended = true;
				this.endScreenUI.showLose();
			}
		}

		// Moves cursor to mouse hit
		this.cursor.get(Transform).position.copy(this.mouse.hit);

		// Unit command
		if (this.binds.controlUnit.onStart && this.debugTileHit.tile) {
			this.unitController.moveUnitsTo(this.mouse.hit);

			// Unit command notification
			new EntityBuilder(this.world)
				.add(
					new Transform({
						position: this.mouse.hit.add(
							new THREE.Vector3(0, 1.5, 0),
						),
					}),
				)
				.add(new EntityLabel("Commanding Units Here"))
				.add(new Lifespan(1))
				.build();
		}

		// Renders all labels/health bars
		this.labelRenderer.render(this.scene, this.camera);

		this.cashUI.update(this.economy.cash);
	}

	clean() {
		super.clean();

		// cleans health bars manually
		this.healthBarSystem.cache.forEach((v) => v.dispose());
		this.healthBarSystem.cache.clear();

		this.textSystem.cache.forEach((v) => v.dispose());
		this.textSystem.cache.clear();
	}
}

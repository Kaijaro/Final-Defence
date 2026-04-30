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
import { Mesh, Transform } from "../../ecs/Components";
import { Perlin } from "../../js/pcg/Perlin";
import TileRenderer, {
    TileRendererComponent,
} from "../../scripts/maps/TileLevelRenderer";

export default class TileGenerationScene extends Scene {
    onStart() {
        this.tileLevel = new TileLevel(this.world);
        this.highlighter = new HighlightController(this.world);

        this.perlin = new Perlin(128);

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

        this.tileLevel.generateGrid(-49, 50, -49, 50, (coords, position) => {
            const builder = this.tileLevel.defaultBuilder(coords, position);
            const nx = coords.x + 49;
            const ny = coords.y + 49;

            const value = this.perlin.octaveNoise(
                nx,
                ny,
                0.1, // frequency - Smoothness
                3, // octaves - Details
                0.5, // persistence - Roughness
                2, // lacunarity - Growth
            );

            const comp = builder.get(TileRendererComponent);
            let color;
            let height = value * 2.3;

            if (value < 0.3) {
                color = new THREE.Color(0, 0, 1); // water
                height = 0;
            } else if (value < 0.5) {
                color = new THREE.Color(0, 1, 0); // grass
            } else if (value < 0.7) {
                color = new THREE.Color(0.5, 0.3, 0.1); // dirt
                height = height * height * height;
            } else {
                color = new THREE.Color(1, 1, 1); // snow
                height = height * height * height;
            }

            comp.color = color;
            comp.setHeight(height);

            return builder;
        });

        this.tileRenderer = new TileRenderer(this.tileLevel, this.scene);
        this.tileRenderer.build();
    }

    update(dt) {}
}

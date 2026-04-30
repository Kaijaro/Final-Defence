import MouseController from "../../controllers/MouseController";
import Level from "../../scripts/domain/Level";
import Scene from "../../engine/Scene";
import * as setup from "../../engine/setup";
import { DebugVisuals } from "../../js/debug/DebugVisuals";

import RenderSystem from "../../systems/RenderSystem";
import * as THREE from "three";
import {
    DebugPrototypeSceneSwitcher,
    DebugRoot,
} from "../../controllers/DebugGuiController";

export default class InputScene extends Scene {
    level = new Level();

    onStart() {
        super.onStart();

        const light = new THREE.DirectionalLight(0xffffff, 1);
        light.position.set(5, 5, 5);
        this.scene.add(light);

        const ambient = new THREE.AmbientLight(0xffffff, 0.3);
        this.scene.add(ambient);

        this.systems.push(new RenderSystem(this.world, this.scene));

        setup.showHelpers(this.scene, this.camera, this.renderer, this.level);

        this.debugger = new DebugVisuals(this.scene);

        this.guiRoot = this.addSystem(new DebugRoot(this));
        new DebugPrototypeSceneSwitcher(this.guiRoot);

        this.last = performance.now();
        this.frames = 0;

        this.mouse = new MouseController(this.inputManager, this.camera);
        this.prioritySystems.push(this.mouse);
    }

    update(dt) {
        this.debugger.showSphere("mouse", this.mouse.hit);
    }
}

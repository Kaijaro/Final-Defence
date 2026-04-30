import MouseController from "../../controllers/MouseController";
import Level from "../../scripts/domain/Level";
import Scene from "../../engine/Scene";
import * as setup from "../../engine/setup";
import { DebugVisuals } from "../../js/debug/DebugVisuals";
import RenderSystem from "../../systems/RenderSystem";
import * as THREE from "three";
import GUI from "lil-gui";

import {
    CSS2DRenderer,
    CSS2DObject,
} from "three/examples/jsm/renderers/CSS2DRenderer.js";
import {
    DebugPrototypeSceneSwitcher,
    DebugRoot,
} from "../../controllers/DebugGuiController";

export default class UIScene extends Scene {
    level = new Level();
    isAvoid = false;
    gui = new GUI();

    params = {
        scale: 1,
    };

    onStart() {
        this.gui.add(this.params, "scale", 0, 10);
        this.createLights();
        this.loadSystems();

        this.labelRenderer = new CSS2DRenderer();
        this.labelRenderer.setSize(window.innerWidth, window.innerHeight);
        document.body.appendChild(this.labelRenderer.domElement);

        this.labelRenderer.domElement.style.position = "absolute";
        this.labelRenderer.domElement.style.top = "0px";
        this.labelRenderer.domElement.style.pointerEvents = "none";
    }

    createLights() {
        const light = new THREE.DirectionalLight(0xffffff, 1);
        light.position.set(5, 5, 5);
        this.scene.add(light);

        const ambient = new THREE.AmbientLight(0xffffff, 0.3);
        this.scene.add(ambient);
    }

    loadSystems() {
        this.mouse = new MouseController(this.inputManager, this.camera);
        this.prioritySystems.push(this.mouse);
        this.debugger = new DebugVisuals(this.scene);

        this.guiRoot = this.addSystem(new DebugRoot(this));
        new DebugPrototypeSceneSwitcher(this.guiRoot);

        this.systems.push(new RenderSystem(this.world, this.scene));

        setup.showHelpers(this.scene, this.camera, this.renderer, this.level);

        this.debugger.createSphere("mouse", new THREE.Vector3(), "red", 1);
        const container = document.createElement("div");
        const div = document.createElement("div");

        div.textContent = "Enemy";

        div.style.color = "white";
        div.style.fontSize = "12px";
        div.style.background = "rgba(0,0,0,0.5)";
        div.style.padding = "2px 4px";
        div.style.borderRadius = "4px";

        container.appendChild(div);

        const label = new CSS2DObject(container);

        label.position.set(0, 2, 0); // lift above sphere
        this.debugger.debugObjects.get("mouse").add(label);
    }

    update(dt) {
        const cameraPos = this.camera.position;

        for (const obj of this.scene.children) {
            obj.traverse((child) => {
                if (child instanceof CSS2DObject) {
                    const worldPos = new THREE.Vector3();
                    child.getWorldPosition(worldPos);

                    const distance = cameraPos.distanceTo(worldPos);

                    const scale = THREE.MathUtils.clamp(10 / distance, 0.25, 2);
                    child.element.firstChild.style.transform = `scale(${scale})`;
                }
            });
        }

        this.debugger.showSphere("mouse", this.mouse.hit);

        this.labelRenderer.render(this.scene, this.camera);
    }
}

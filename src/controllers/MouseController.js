import Action from "../engine/input/Action";
import InputManager from "../engine/input/InputManager";
import * as THREE from "three";

export default class MouseController {
    /**
     *
     * Holds all mouse functions and applies simple raycasting on y=0 plane
     *
     * @param {InputManager} inputManager
     * @param {THREE.Camera} camera
     */
    constructor(inputManager, camera) {
        this.inputManager = inputManager;
        this.camera = camera;

        this.didHit = false;

        this.lmb = this.inputManager.bindMouseButton(0, "mouse-lmb");
        this.mmb = this.inputManager.bindMouseButton(1, "mouse-mmb");
        this.rmb = this.inputManager.bindMouseButton(2, "mouse-rmb");
        this.scroll = this.inputManager.bindMouseScroll("mouse-scroll");
        this.mouse = this.inputManager.bindMousePosition("mouse-position");
    }

    update(dt) {
        const mouse = this.mouse.value;

        const ndc = new THREE.Vector2(
            (mouse.x / window.innerWidth) * 2 - 1,
            -(mouse.y / window.innerHeight) * 2 + 1,
        );

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(ndc, this.camera);

        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const intersection = new THREE.Vector3();

        raycaster.ray.intersectPlane(plane, intersection);

        this.hit = intersection;
        this.didHit = Boolean(intersection);
    }
}

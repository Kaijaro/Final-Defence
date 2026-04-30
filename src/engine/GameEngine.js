import * as THREE from "three";
import Scene from "./Scene";
import Stats from "stats.js";
import AssetLoader from "./AssetLoader";
/**
 * @typedef {new (gameEngine: GameEngine) => Scene} SceneClass
 */

/**
 * The root of the application
 *
 * Drives frame updates, and scenes
 */
export default class GameEngine {
    clock = new THREE.Timer();

    /** @type {Scene} */
    scene = null;

    // This is that fps UI in the top left
    stats = new Stats();

    // This is used for potential race conditions when switching scenes
    #ready = false;
    #token = 0;

    constructor() {
        document.body.appendChild(this.stats.dom);
    }

    async init() {
        await AssetLoader.load();
    }

    /**
     *
     * @param {SceneClass} SceneClass
     */
    start(SceneClass) {
        this.setScene(SceneClass);
        this.update = this.update.bind(this);
        this.update();
    }

    /**
     *
     * @param {SceneClass} SceneClass
     */
    async setScene(SceneClass) {
        this.#ready = false;
        const token = ++this.#token;

        const oldScene = this.scene;
        if (oldScene != null) {
            await oldScene.onRemove();
            oldScene.clean();
        }

        const scene = new SceneClass(this);
        await scene.onStart();
        if (this.#token !== token) return;

        this.scene = scene;
        this.#ready = true;
    }

    update() {
        if (this.#ready) {
            this.stats.begin();

            this.clock.update();
            const dt = this.clock.getDelta();
            this.scene.updateSystems(dt);
            this.scene.render(dt);

            this.stats.end();
        }

        requestAnimationFrame(this.update);
    }
}

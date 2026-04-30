import EntityManager from "../ecs/core/EntityManager";
import UIManager from "../scripts/ui/screen/UIManager";
import GameEngine from "./GameEngine";
import InputManager from "./input/InputManager";
import * as setup from "./setup";

/**
 * Represents an isolated state with it's own entity manager and three scene
 *
 * Base class handles core set up and transition clean up
 */
export default class Scene {
    /** @type {Array<HTMLElement>} Storing this is required for clean-up*/
    nodes = [];

    // Systems that will run each frame
    systems = [];

    /**
     *
     * @param {GameEngine} gameEngine
     */
    constructor(gameEngine) {
        this.gameEngine = gameEngine;
        this.camera = setup.createCamera();
        this.scene = setup.createScene();
        this.renderer = setup.createRenderer();
        this.nodes.push(document.body.appendChild(this.renderer.domElement));

        this.world = new EntityManager();
        this.world.scene = this.scene;

        this.inputManager = new InputManager();

        // These will run before regular systems
        // Typically holds input controllers
        this.prioritySystems = [this.inputManager];

        // Holds the root UI object
        this.UIManager = new UIManager();
    }

    /**
     * Adds a system to the scene
     *
     * @template T
     * @param {T} system
     * @param {boolean} isPriority
     * @returns {T}
     */
    addSystem(system, isPriority = false) {
        if (isPriority) {
            this.prioritySystems.push(system);
        } else {
            this.systems.push(system);
        }

        return system;
    }

    /**
     * updates all the systems
     *
     * @param {number} dt
     */
    updateSystems(dt) {
        // This is where entities are deleted when delete is called
        this.world.clean();

        // Updates priority systems
        for (const system of this.prioritySystems) {
            system.update(dt);
        }

        // Updates the base class scene
        this.update(dt);

        // Updates the other systems
        for (const system of this.systems) {
            system.update(dt);
        }
    }

    /**
     * @param {Number} dt Seconds
     */
    render(dt) {
        this.renderer.render(this.scene, this.camera);
    }

    async onRemove() {}

    async onStart() {}

    clean() {
        this.nodes.forEach((node) => node.remove());
        this.UIManager.root.remove();
    }

    /**
     * @param {Number} dt Seconds
     */
    update(dt) {}
}

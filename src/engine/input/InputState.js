import * as THREE from "three";

/**
 * Input State is the generic - unorganized and unsynchronized input state
 * The Input manager will read from here as the central source of truth
 */
export default class InputState {
    /** @type {Map<String, Boolean>} Key -> State */
    keys = new Map();

    mouse = {
        /** @type {Map<Number, Boolean>} */
        buttons: new Map(),
        position: new THREE.Vector2(),
        delta: new THREE.Vector2(),
        wheel: 0,
    };

    beginFrame() {
        this.mouse.delta.x = 0;
        this.mouse.delta.y = 0;
        this.mouse.wheel = 0;
    }

    /**
     *
     * @param {String} key keyId
     */
    onKeyDown(key) {
        this.keys.set(key, true);
    }

    /**
     *
     * @param {String} key keyId
     */
    onKeyUp(key) {
        this.keys.set(key, false);
    }

    /**
     *
     * @param {THREE.Vector2} newPosition
     */
    onMouseMove(x, y) {
        const newPos = new THREE.Vector2(x, y);

        this.mouse.delta.add(newPos.clone().sub(this.mouse.position));

        this.mouse.position.copy(newPos);
    }

    /**
     *
     * @param {Number} button Mouse Button Id
     */
    onMouseDown(button) {
        this.mouse.buttons.set(button, true);
    }

    /**
     *
     * @param {Number} button Mouse Button Id
     */
    onMouseUp(button) {
        this.mouse.buttons.set(button, false);
    }

    /**
     *
     * @param {Number} delta
     */
    onWheel(delta) {
        this.mouse.wheel += delta;
    }
}

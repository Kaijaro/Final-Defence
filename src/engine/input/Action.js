import * as THREE from "three";

/**
 * Actions represent a frame-based state of a keybind
 * They're managed by the input manager
 */
export default class Action {
    /**
     * @template T
     * @param {String} name
     * @param {T} initialValue
     */
    constructor(name, initialValue) {
        this.name = name;
        this.value = initialValue;
        this.previous = initialValue;
        this.default =
            initialValue instanceof THREE.Vector2
                ? initialValue.clone()
                : initialValue;
    }

    update(nextValue) {
        this.previous = this.value;
        this.value = nextValue;
    }

    /**
     * Only used for boolean action types
     */
    get held() {
        return Boolean(this.value);
    }

    get onStart() {
        return this.value && !this.previous;
    }

    get onEnd() {
        return !this.value && this.previous;
    }

    // This seems to be unreliable
    get onChanged() {
        return this.value !== this.previous;
    }
}

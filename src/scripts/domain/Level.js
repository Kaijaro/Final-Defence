import * as THREE from "three";
import { randFloat } from "three/src/math/MathUtils.js";

// Currently not used

/**
 * Represents a space for a scene
 */
export default class Level {
    /**
     *
     * @param {{width:Number, depth:number}} param0
     */
    constructor({ width = 30, depth = 30 } = {}) {
        this.width = width;
        this.depth = depth;
    }

    get xMin() {
        return -this.width / 2;
    }

    get xMax() {
        return this.width / 2;
    }

    get zMin() {
        return -this.depth / 2;
    }

    get zMax() {
        return this.depth / 2;
    }

    /**
     *
     * @param {THREE.Vector3} position
     * @returns
     */
    wrapPosition(position) {
        return new THREE.Vector3(
            THREE.MathUtils.euclideanModulo(
                position.x - this.xMin,
                this.width,
            ) + this.xMin,
            position.y,
            THREE.MathUtils.euclideanModulo(
                position.z - this.zMin,
                this.depth,
            ) + this.zMin,
        );
    }

    randomPosition(padding = 0) {
        return new THREE.Vector3(
            randFloat(this.xMin + padding, this.xMax - padding),
            0,
            randFloat(this.zMin + padding, this.zMax - padding),
        );
    }
}

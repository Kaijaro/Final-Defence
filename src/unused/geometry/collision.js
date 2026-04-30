import * as THREE from "three";

export class CircleShape {
    type = "circle";

    constructor(radius = 1, offset = new THREE.Vector3()) {
        this.radius = radius;
        this.radiusSq = radius * radius;
        this.offset = offset;
    }
}

export class BoxShape {
    type = "box";

    constructor(
        halfExtents = new THREE.Vector3(1, 1, 1),
        offset = new THREE.Vector3(),
    ) {
        this.halfExtents = halfExtents;
        this.offset = offset;
    }
}

/**
 * @typedef {CircleShape | BoxShape} ColliderShape
 * @exports ColliderShape
 */

const _tmp = new THREE.Vector3();

/**
 *
 * @param {THREE.Vector3} point
 * @param {THREE.Vector3} origin
 * @param {ColliderShape} shape
 */
export function pointInShape(point, origin, shape) {
    if (shape instanceof CircleShape) {
        return (
            point.distanceToSquared(_tmp.copy(origin).add(shape.offset)) <
            shape.radiusSq
        );
    }

    if (shape instanceof BoxShape) {
        _tmp.copy(point).sub(origin).sub(shape.offset);

        return (
            Math.abs(_tmp.x) <= shape.halfExtents.x &&
            Math.abs(_tmp.y) <= shape.halfExtents.y &&
            Math.abs(_tmp.z) <= shape.halfExtents.z
        );
    }

    console.warn(`Unknown shape ${shape}`);
    return false;
}

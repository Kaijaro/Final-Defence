import { Vector3 } from "three";
import * as THREE from "three";

import EntityInterface from "../entities/EntityInterface";
import Path from "../pathfinding/Path";
import { Tile } from "../maps/TileLevel";
import { Dynamics, Transform } from "../../ecs/Components";
import Entity from "../../ecs/core/Entity";

export class Seek {
    /**
     *
     * @param {Vector3 | EntityInterface} target
     */
    constructor(target = new THREE.Vector3()) {
        this.target = target;
    }
}

export class Flee {
    /**
     *
     * @param {Vector3 | EntityInterface} target
     */
    constructor(target = new THREE.Vector3()) {
        this.target = target;
    }
}

export class Pursue {
    /**
     *
     * @param {EntityInterface} target
     * @param {number} [lookahead=1]
     */
    constructor(target, lookahead = 1) {
        this.target = target;
        this.lookahead = lookahead;
    }
}

export class Evade {
    /**
     *
     * @param {EntityInterface} target
     * @param {number} [lookahead=1]
     */
    constructor(target, lookahead = 1) {
        this.target = target;
        this.lookahead = lookahead;
    }
}

export class Wander {
    constructor({ distance = 5, radius = 2, angle = 0.3 } = {}) {
        this.distance = distance;
        this.angle = angle;
        this.radius = radius;
        this.wanderAngle = Math.random() * 2 * Math.PI;
    }
}

export class CollisionAvoid {
    constructor({
        lookAheadTime = 1,
        whiskerAngle = Math.PI / 6,
        whiskerLength = 2,
        avoidDistance = 2,
    } = {}) {
        /** @type {number} */
        this.lookAheadTime = lookAheadTime;
        /** @type {number} */
        this.whiskerAngle = whiskerAngle;
        /** @type {number} */
        this.whiskerLength = whiskerLength;
        /** @type {number} */
        this.avoidDistance = avoidDistance;
    }
}

export class FollowFlowField {}

export class LookAt {
    /**
     *
     * @param {Entity} target
     */
    constructor(target) {
        this.target = target;
    }
}

export class PathFollow {
    // Determines if a path was changed or has been set
    signature = -1;

    /**
     *
     * @param {Path<Tile>} path
     * @param {{lookAheadTime: number, radius:number, snapY:boolean}} param1
     */
    constructor(path, { lookAheadTime = 1, radius = 0.1, snapY = true } = {}) {
        this.path = path;
        this.lookAheadTime = lookAheadTime;
        this.radius = radius;
        this.snapY = true;

        /** @type {number} */
        this.targetIndex = 0;
    }
}

export class Separate {
    /**
     * @template ComponentClass
     *
     * @param {Map<ComponentClass, number>} separationMap
     */
    constructor(separationMap) {
        this.separationMap = separationMap ?? new Map();
    }

    add(component, radius) {
        this.separationMap.set(component, radius);
        return this;
    }
}

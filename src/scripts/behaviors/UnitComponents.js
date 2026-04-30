import { Vector3 } from "three";
import Entity from "../../ecs/core/Entity";
import { Tile } from "../maps/TileLevel";
import * as THREE from "three";
import Path from "../pathfinding/Path";
import Query from "../../ecs/core/Query";

/**
 * Tags representing teams
 */
export class FriendlyUnit {}
export class EnemyUnit {}

/**
 * Basic attack component
 */
export class Attack {
    constructor({ damage = 1, cooldown = 1 } = {}) {
        this.damage = damage;
        this.cooldown = cooldown;

        this.timeSinceLastAttack = 0;
    }
}

/**
 * Basic targeting
 *
 * target is filled with an entity when it is in range
 *
 * only looks for a target that has a certain component (usually friendly or enemy unit)
 */
export class Targeting {
    constructor(targetClass, { range = 5 } = {}) {
        this.targetClass = targetClass;
        this.range = range;
        this.rangeSqr = range * range;

        /** @type {Entity?} */
        this.target = null;
    }
}

/**
 * Given to units that spawn from a spawner
 *
 * Used to update to a new path if the target has been destroyed
 */
export class PathFollowTarget {
    /**
     *
     * @param {Entity} target
     * @param {Query} query
     */
    constructor(target, query) {
        this.target = target;
        this.query = query;
    }
}

/**
 * Heath of an entity
 *
 * Entities with heath are given a health bar and can be destroyed
 */
export class Health {
    constructor({ max = 5, current } = {}) {
        this.max = max;
        /** @type {number} */
        this.current = current ?? max;
    }
}

/**
 * Given to a unit with the FSM that will make the entity path find to that tile
 */
export class MoveCommand {
    /**
     *
     * @param {Tile} targetTile
     */
    constructor(targetTile) {
        this.targetTile = targetTile;
    }
}

// Friendly Base: Health + FriendlyUnit + Base
// Enemy Base: Health + FriendlyUnit + Base + Spawner
export class Base {}

// Tower Represents static buildings
export class TowerTag {}

/**
 * Tells the units that spawn from a spawner to path find to that entity's tile
 * By default, Friendly bases and Oil Rigs have this
 */
export class SpawnerTargetTag {}

// Bullet effect
export class AttackVFX {
    created = false;
    lifetime = 0.1;

    /**
     *
     * @param {Vector3} from
     * @param {Vector3} to
     */
    constructor(from, to) {
        this.from = from;
        this.to = to;
    }
}

// Marks this entity as a spawner object
// If the entity does not have enemyUnit component, it will spawn friendly units
export class Spawner {
    /** @type {Map<Entity, Path<Tile>>} */
    paths = new Map();

    constructor({ interval = 5, target = [SpawnerTargetTag] } = {}) {
        this.interval = interval;
        this.cooldown = interval;
        this.target = target;
    }
}

// Tag used by the EntityBehaviourSystem to add an unit FSM to this entity
export class UnitBehaviour {}

// Pivot point for the look at system
export class LookAtPivot {
    /**
     *
     * @param {THREE.Object3D<THREE.Object3DEventMap>} pivot
     */
    constructor(pivot) {
        this.pivot = pivot;
    }
}

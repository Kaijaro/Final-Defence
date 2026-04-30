import { randInt } from "three/src/math/MathUtils.js";
import { Mesh, Transform } from "../../ecs/Components";
import Entity from "../../ecs/core/Entity";
import EntityManager from "../../ecs/core/EntityManager";
import State from "../../js/ai/decisions/state-machines/State";
import { Tile, TileLevel } from "../maps/TileLevel";
import { AStar } from "../pathfinding/Astar";
import { HPAStar } from "../pathfinding/HPA/HPAStar";
import { LookAt, PathFollow } from "./AIComponents";
import { MoveCommand, PathFollowTarget, Targeting } from "./UnitComponents";

/** @typedef {{entity: Entity, world:EntityManager, map:TileLevel}} UnitData */

/** @extends {State<UnitData>} */
class EntityState extends State {
    constructor(...params) {
        super(...params);

        this.pathfinding = new HPAStar(this.map, AStar.euclidean);
    }
    get valid() {
        return this.data.entity.exists;
    }

    get entity() {
        return this.data.entity;
    }

    get world() {
        return this.data.world;
    }

    get map() {
        return this.data.map;
    }

    /**
     * Creates a path to a goal using hpa*
     *
     * @param {Tile} goal
     */
    generatePath(goal) {
        const tile = this.map.getTileByWorld(
            this.entity.get(Transform).position,
        );
        if (!tile) return this.pathfinding.emptyPath;

        return this.pathfinding.findPath(tile, goal, this.map);
    }

    /**
     * If this is a entity created from a spawner, it will find a new path
     * to a target type if it has been destroyed
     *
     */
    persistTarget() {
        const target = this.entity.get(PathFollowTarget);
        if (target.target.exists) return;

        const candidates = Array.from(target.query);
        if (candidates.length === 0) return;

        const newTarget = candidates[randInt(0, candidates.length - 1)];
        const targetTile = this.map.getTileByWorld(
            newTarget.get(Transform).position,
        );

        const pathFollower = this.entity.get(PathFollow);
        pathFollower.path = this.generatePath(targetTile);
        pathFollower.targetIndex = 0;

        target.target = newTarget;
    }
}

/**
 * No commands given - Waits for a command or target
 */
export class IdleState extends EntityState {
    enter() {
        //this.entity.get(Mesh).setColor("yellow");
    }

    exit() {}

    update(dt) {
        if (this.entity.has(PathFollowTarget)) this.persistTarget();

        if (AttackState.tryEnter(this)) return;
        if (MoveState.tryEnter(this)) return;
    }
}

/**
 * Moves to a targeted location
 *
 * - Transitions to attack if an enemy is in range
 * - Transition to idle when reaches location
 */
export class MoveState extends EntityState {
    /**
     *
     * @param {EntityState} state
     */
    static tryEnter(state) {
        if (this.hasNewCommand(state)) {
            state.stateMachine.switchState(MoveState);
            return true;
        }

        return false;
    }

    /**
     *
     * @param {EntityState} state
     */
    static hasNewCommand(state) {
        if (!state.entity.has(MoveCommand)) return false;
        if (!state.entity.has(PathFollow)) return true;

        const cmd = state.entity.get(MoveCommand);
        const pathFollow = state.entity.get(PathFollow);

        return cmd.targetTile.index !== pathFollow.path.last?.data?.index;
    }

    /**
     *
     * @param {EntityState} state
     */
    static isPathCompleted(state) {
        if (!state.entity.has(PathFollow)) return true;
        const pathFollow = state.entity.get(PathFollow);

        if (pathFollow.path.nodes.length === 0) return true;
        if (pathFollow.targetIndex === pathFollow.path.last.index) return true;

        return false;
    }

    enter() {
        //this.entity.get(Mesh).setColor("blue");

        const cmd = this.entity.get(MoveCommand);
        const path = this.generatePath(cmd.targetTile);

        this.entity.add(new PathFollow(path));
    }

    exit() {
        this.entity.removeComponent(PathFollow);
    }

    update(dt) {
        if (AttackState.tryEnter(this)) return;

        if (MoveState.isPathCompleted(this)) {
            this.entity.removeComponent(MoveCommand);
            return this.stateMachine.switchState(IdleState);
        }

        if (MoveState.tryEnter(this)) return;
    }
}

/**
 * Attacking an enemy state
 *
 * Remains still and attacks the enemy
 *
 * Returns to idle when the enemy is destroyed (or moving if it has a goal)
 */
export class AttackState extends EntityState {
    /**
     *
     * @param {EntityState} state
     */
    static tryEnter(state) {
        if (this.hasTarget(state)) {
            state.stateMachine.switchState(AttackState);
            return true;
        }

        return false;
    }

    enter() {
        //this.entity.get(Mesh).setColor("red");
        this.entity.add(new LookAt(this.target));
    }

    exit() {}

    update(dt) {
        if (!AttackState.hasTarget(this)) {
            this.stateMachine.switchState(IdleState);
            return;
        }

        const target = this.target;
        if (!target) return;

        if (!this.entity.has(LookAt)) {
            this.entity.add(new LookAt(target));
        }

        const lookAt = this.entity.get(LookAt);

        if (lookAt.target !== target) {
            lookAt.target = this.target;
        }
    }

    /**
     *
     * @param {EntityState} state
     */
    static hasTarget(state) {
        if (!state.entity.has(Targeting)) return false;
        const targeting = state.entity.get(Targeting);

        if (targeting.target) {
            return true;
        }

        return false;
    }

    get target() {
        if (!this.entity.has(Targeting)) return;
        return this.entity.get(Targeting).target;
    }
}

import EntityManager from "../ecs/core/EntityManager";
import EntityBuilder from "../scripts/entities/EntityBuilder";
import { ObstructionComp, Tile, TileLevel } from "../scripts/maps/TileLevel";
import * as THREE from "three";
import { Seek, Separate, Wander } from "../scripts/behaviors/AIComponents";
import {
    Attack,
    EnemyUnit,
    FriendlyUnit,
    Health,
    MoveCommand,
    Targeting,
} from "../scripts/behaviors/UnitComponents";
import { IdleState } from "../scripts/behaviors/UnitBehaviours";
import StateMachine from "../js/ai/decisions/state-machines/StateMachine";
import Entity from "../ecs/core/Entity";
import { BoundingBox2D, Dynamics } from "../ecs/Components";

/**
 * This isn't used anymore and was superseded by the placement controller
 */

export default class UnitController {
    /**
     *
     * @param {EntityManager} world
     * @param {TileLevel} map
     */
    constructor(world, map) {
        this.world = world;
        this.map = map;
    }

    /** @type {Set<StateMachine<Entity>>} */
    #stateMachines = new Set();

    /**
     *
     * @param {THREE.Vector3} position
     */
    spawnUnitAt(position) {
        const tile = this.map.getTileByWorld(position);
        if (!tile) return;

        const unit = new EntityBuilder(this.world)
            .createUnitOn(tile, false)
            .build();

        // this.#stateMachines.add(
        //     new StateMachine(IdleState, {
        //         entity: unit,
        //         world: this.world,
        //         map: this.map,
        //     }),
        // );
    }

    spawnTowerAt(position) {
        const tile = this.map.getTileByWorld(position);
        if (!tile) return;

        const tower = new EntityBuilder(this.world)
            .createTowerOn(tile, false)
            .build();
    }

    spawnEnemyAt(position) {
        /**f
         *
         * @param {THREE.Vector3} position
         */
        const tile = this.map.getTileByWorld(position);
        if (!tile) return;

        const enemy = new EntityBuilder(this.world).createUnitOn(tile).build();

        // this.#stateMachines.add(
        //     new StateMachine(IdleState, {
        //         entity: enemy,
        //         world: this.world,
        //         map: this.map,
        //     }),
        // );
    }

    /**
     *
     * @param {THREE.Vector3} position
     */
    moveUnitsTo(position) {
        const tile = this.map.getTileByWorld(position);
        if (!tile) return;

        for (let unit of Array.from(
            this.world.queryByComponents(FriendlyUnit, Dynamics),
        )) {
            unit.add(new MoveCommand(tile));
        }
    }

    update(dt) {
        // for (const sm of this.#stateMachines) {
        //     if (!sm.state.valid) {
        //         this.#stateMachines.delete(sm);
        //         continue;
        //     }
        //     sm.update(dt);
        // }
    }
}

import EntityManager from "../ecs/core/EntityManager";
import { UnitBehaviour } from "../scripts/behaviors/UnitComponents";
import Entity from "../ecs/core/Entity";
import StateMachine from "../js/ai/decisions/state-machines/StateMachine";
import { TileLevel } from "../scripts/maps/TileLevel";
import { IdleState } from "../scripts/behaviors/UnitBehaviours";

export class EntityBehaviourSystem {
    /** @type {Map<Entity, StateMachine<Entity>>} */
    #stateMachines = new Map();

    /**
     *
     * @param {EntityManager} world
     * @param {TileLevel} map
     */
    constructor(world, map) {
        this.world = world;
        this.map = map;

        this.world.subscribeComponentAdded(
            UnitBehaviour,
            (entity, component) => {
                if (this.#stateMachines.has(entity)) return;

                this.#stateMachines.set(
                    entity,
                    new StateMachine(
                        IdleState,
                        {
                            entity: entity,
                            world: this.world,
                            map: this.map,
                        },
                        false,
                    ),
                );
            },
        );
    }

    update(dt) {
        for (const [e, sm] of this.#stateMachines) {
            if (!sm.state.valid) {
                this.#stateMachines.delete(e);
                continue;
            }
            sm.update(dt);
        }
    }
}

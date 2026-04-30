import EntityManager from "../ecs/core/EntityManager";
import { Lifespan } from "../ecs/Components";
import Level from "../scripts/domain/Level";

export default class LifespanSystem {
    /**
     *
     * @param {EntityManager} world
     * @param {Level} level
     */
    constructor(world) {
        this.world = world;
    }

    update(dt) {
        for (const e of this.world.queryByComponents(Lifespan)) {
            const lifespan = e.get(Lifespan);
            lifespan.remainingTime -= dt;

            if (lifespan.remainingTime <= 0) {
                e.delete();
            }
        }
    }
}

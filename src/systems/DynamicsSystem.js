import EntityManager from "../ecs/core/EntityManager";
import * as THREE from "three";
import { Dynamics, Transform } from "../ecs/Components";

export default class DynamicsSystem {
    /**
     *
     * @param {EntityManager} world
     */
    constructor(world) {
        this.world = world;
    }

    update(dt) {
        const query = this.world.queryByComponents(Transform, Dynamics);

        for (const e of query) {
            const dynamics = e.get(Dynamics);
            const transform = e.get(Transform);
            transform.lastPosition.copy(transform.position);

            dynamics.velocity.addScaledVector(dynamics.acceleration, dt);
            dynamics.velocity.multiplyScalar(dynamics.friction);
            dynamics.velocity.clampLength(0, dynamics.topSpeed);

            if (dynamics.velocity.lengthSq() > 0.05) {
                const angle = Math.atan2(
                    dynamics.velocity.x,
                    dynamics.velocity.z,
                );
                transform.rotation.y = angle;
            }

            transform.position.addScaledVector(dynamics.velocity, dt);
            dynamics.acceleration.set(0, 0, 0);
        }
    }
}

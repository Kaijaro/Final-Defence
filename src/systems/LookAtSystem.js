import EntityManager from "../ecs/core/EntityManager";
import * as THREE from "three";
import { Dynamics, Mesh, Renderable, Transform } from "../ecs/Components";
import { LookAt } from "../scripts/behaviors/AIComponents";
import { LookAtPivot } from "../scripts/behaviors/UnitComponents";

export default class LookAtSystem {
    /**
     *
     * @param {EntityManager} world
     */
    constructor(world) {
        this.world = world;
    }

    #temp = new THREE.Vector3();

    update(dt) {
        for (const e of Array.from(this.world.queryByComponents(LookAt))) {
            const transform = e.get(Transform);
            const lookAt = e.get(LookAt);

            if (!lookAt.target || !lookAt.target.exists) {
                e.removeComponent(LookAt);
                continue;
            }

            const targetTransform = lookAt.target.get(Transform);
            const direction = this.#temp
                .copy(targetTransform.position)
                .sub(transform.position)
                .setLength(1);

            const angle = Math.atan2(direction.x, direction.z);

            if (e.has(LookAtPivot)) {
                e.get(LookAtPivot).pivot.rotation.y =
                    angle - transform.rotation.y;
            } else {
                transform.rotation.y = angle;
            }
        }
    }
}

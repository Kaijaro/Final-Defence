import EntityManager from "../ecs/core/EntityManager";
import * as THREE from "three";
import { Dynamics, Mesh, Renderable, Transform } from "../ecs/Components";
import Level from "../scripts/domain/Level";

export default class LevelWrapper {
    /**
     *
     * @param {EntityManager} world
     * @param {Level} level
     */
    constructor(world, level) {
        this.world = world;
        this.level = level;
    }

    update(dt) {
        for (const e of this.world.queryByComponents(Transform, Dynamics)) {
            const transform = e.get(Transform);

            transform.position = this.level.wrapPosition(transform.position);
        }
    }
}

export class LevelBounder {
    /**
     *
     * @param {EntityManager} world
     * @param {number} minX
     * @param {number} maxX
     * @param {number} minZ
     * @param {number} maxZ
     */
    constructor(world, minX, maxX, minZ, maxZ, pad = 0) {
        this.world = world;
        this.minZ = minZ + pad;
        this.maxZ = maxZ - pad;
        this.minX = minX + pad;
        this.maxX = maxX - pad;

        console.log(this);
    }

    update(dt) {
        for (const e of this.world.queryByComponents(Transform, Dynamics)) {
            const pos = e.get(Transform).position;
            pos.set(
                Math.min(this.maxX, Math.max(this.minX, pos.x)),
                pos.y,
                Math.min(this.maxZ, Math.max(this.minZ, pos.z)),
            );
        }
    }
}

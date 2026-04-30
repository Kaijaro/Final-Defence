import EntityManager from "../ecs/core/EntityManager";
import * as THREE from "three";
import { Dynamics, Transform } from "../ecs/Components";
import { TileLevel } from "../scripts/maps/TileLevel";
import EntityInterface from "../scripts/entities/EntityInterface";

export default class TileEffectsSystem {
    /**
     *
     * @param {EntityManager} world
     * @param {TileLevel} tileLevel
     */
    constructor(world, tileLevel) {
        this.world = world;
        this.tileLevel = tileLevel;
    }

    update(dt) {
        const query = this.world.queryByComponents(Transform, Dynamics);

        for (const e of query) {
            const iEntity = new EntityInterface(e);
            const currentTile = this.tileLevel.getTileByWorld(iEntity.position);
            if (!currentTile) continue;

            const slowdown = 1 / currentTile.cost;
            const speed = iEntity.velocity.length();
            const newSpeed = Math.min(iEntity.topSpeed * slowdown, speed);
            iEntity.velocity.setLength(newSpeed);

            iEntity.position.setY(currentTile.top.y + 0.5);
        }
    }
}

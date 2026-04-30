import Entity from "../../ecs/core/Entity";
import EntityManager from "../../ecs/core/EntityManager";
import { PathFollow } from "../behaviors/AIComponents";
import { Tile } from "../maps/TileLevel";
import EntityBuilder from "./EntityBuilder";

/**
 * Spawn definitions used by wave system
 */
export class Enemy {
    constructor() {
        if (new.target == Enemy) {
            throw new Error("Can't construct abstract class Enemy");
        }
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     * @param {Path} path
     *
     * @returns {Entity}
     */
    build(world, tile, path, isEnemy = true) {
        throw new Error("Build not defined on sub class");
    }
}

export class SampleDynamicEnemy extends Enemy {
    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    build(world, tile, path, isEnemy = true) {
        const builder = new EntityBuilder(world);
        builder.createUnitOn(tile, isEnemy);
        builder.add(new PathFollow(path));

        return builder.build();
    }
}

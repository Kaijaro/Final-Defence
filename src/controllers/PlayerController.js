import { BoundingBox2D, Dynamics } from "../ecs/Components";
import Entity from "../ecs/core/Entity";
import EntityManager from "../ecs/core/EntityManager";
import InputManager from "../engine/input/InputManager";
import EntityBuilder from "../scripts/entities/EntityBuilder";
import { TileLevel } from "../scripts/maps/TileLevel";
import * as THREE from "three";

/**
 * This controller was used for testing, but no player controller is used in game
 */

export default class PlayerController {
    /**
     *
     * @param {Entity} entity
     * @param {InputManager} inputManager 2dAxis Input
     */
    constructor(entity, inputManager) {
        this.player = entity;
        this.inputManager = inputManager;

        this.inputManager.bindKeyAxis2d("Move", {
            x: { xForward: "d", xBack: "a" },
            y: { yForward: "s", yBack: "w" },
            scale: 3000,
        });

        this.inputManager.bindKeyAxis2d("Move", {
            x: { xForward: "arrowright", xBack: "arrowleft" },
            y: { yForward: "arrowdown", yBack: "arrowup" },
            scale: 3000,
        });
    }

    /**
     *
     * @param {THREE.Vector3} position
     * @param {TileLevel} map
     * @param {EntityManager} world
     */
    static createPlayer(map, world) {
        const tile = map.getRandomTile(true);
        return new EntityBuilder(world)
            .createDynamic({
                position: tile.top.add(new THREE.Vector3(0, 0.5, 0)),
                friction: 0.99,
                color: "lime",
            })
            .add(new BoundingBox2D({ sizeX: 0.5, sizeZ: 0.5 }))
            .build();
    }

    update(dt) {
        const dynamics = this.player.get(Dynamics);
        const moveAction = this.inputManager.getAction("Move");
        dynamics.acceleration.x = moveAction.value.x * dt;
        dynamics.acceleration.z = moveAction.value.y * dt;
    }
}

import EntityManager from "../ecs/core/EntityManager";
import * as THREE from "three";
import { Dynamics, Transform } from "../ecs/Components";
import { FlowField } from "../js/ai/pathfinding/FlowField";
import { FollowFlowField } from "../scripts/behaviors/AIComponents";
import { TileMap } from "../js/maps/TileMap";
import EntityInterface from "../scripts/entities/EntityInterface";
import { SteeringBehaviours } from "../js/ai/steering/SteeringBehaviours";
import Level from "../scripts/domain/Level";

export default class FlowFollowSystem {
    /**
     *
     * @param {EntityManager} world
     * @param {FlowField} flowField
     * @param {TileLevel} tileMap
     */
    constructor(world, flowField, tileMap) {
        this.world = world;
        this.flowField = flowField;
        this.tileMap = tileMap;
    }

    update(dt) {
        const query = this.world.queryByComponents(FollowFlowField);

        for (const e of query) {
            const iEntity = new EntityInterface(e);

            const tilePos = this.tileMap.localize(
                this.tileMap.quantize(iEntity.position),
            );
            const flow = this.flowField.getFlowFromPosition(iEntity.position);

            const arriveForce = SteeringBehaviours.arrive(
                iEntity,
                tilePos.addScaledVector(flow, this.tileMap.tileSize),
                1,
                this.tileMap.tileSize / 3,
            );

            iEntity.applyForce(arriveForce);
        }
    }
}

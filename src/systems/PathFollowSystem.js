import EntityManager from "../ecs/core/EntityManager";
import * as THREE from "three";
import { Dynamics, Transform } from "../ecs/Components";
import { PathFollow } from "../scripts/behaviors/AIComponents";
import EntityInterface from "../scripts/entities/EntityInterface";
import { SteeringBehaviours } from "../js/ai/steering/SteeringBehaviours";

export default class PathFollowSystem {
    /**
     *
     * @param {EntityManager} world
     */
    constructor(world) {
        this.world = world;
    }

    /**
     *
     * @param {EntityInterface} entity
     * @param {PathFollow} pathFollow
     */
    #reynolds(entity, pathFollow) {
        // Empty steering force to return
        let steer = new THREE.Vector3();

        // Getting our predictedLocation
        const predictedChange = entity.velocity
            .clone()
            .multiplyScalar(pathFollow.lookAheadTime);
        const predictedLocation = entity.position.clone().add(predictedChange);

        // Responds to sudden path changes
        if (pathFollow.signature !== pathFollow.path.signature) {
            pathFollow.targetIndex = pathFollow.path.nearest(entity.position);

            pathFollow.signature = pathFollow.path.signature;
        }

        // Break on invalid path
        if (pathFollow.targetIndex === -1) return steer;

        const target = pathFollow.path.nodes[pathFollow.targetIndex];

        // Test to see if we are on our last index
        if (target === pathFollow.path.last) {
            const targetPos = target.position.clone();
            targetPos.setY(entity.position.y);

            return SteeringBehaviours.arrive(
                entity,
                targetPos,
                pathFollow.radius,
                0.5,
            );
        }

        // This is the start and end of our path segment
        // Start will never be the last path element
        const [startUnbound, endUnbound] = target.segment;
        const start = startUnbound.clone().setY(entity.position.y);
        const end = endUnbound.clone().setY(entity.position.y);

        // Get our two vectors for projection
        const startToPredict = predictedLocation.clone().sub(start);
        const startToEnd = end.clone().sub(start);

        // Get our scalar projection
        // let scalarProjection =
        //     startToPredict.dot(startToEnd) / startToEnd.length();

        // // If our scalar projection is < 0, we set it to 0
        // scalarProjection = Math.max(0, scalarProjection);
        const lengthSq = startToEnd.lengthSq();
        let scalarProjection = startToPredict.dot(startToEnd) / lengthSq;
        scalarProjection = Math.max(0, Math.min(1, scalarProjection));

        // If our scalar projection is
        // Greater than the length of our path segment
        // Move on
        if (scalarProjection >= 1) {
            pathFollow.targetIndex++;
        }

        // Get our vector projection (position on the path)
        //const vectorProjection = startToEnd.clone().setLength(scalarProjection);
        //const positionOnPath = start.clone().add(vectorProjection);
        const positionOnPath = start
            .clone()
            .add(startToEnd.clone().multiplyScalar(scalarProjection));

        // Get our little bit extra!
        const extra = startToEnd.clone().setLength(pathFollow.radius);
        extra.add(positionOnPath);

        // Always seek forward
        steer = SteeringBehaviours.seek(entity, extra);

        const toPath = positionOnPath.clone().sub(entity.position);
        if (toPath.length() > pathFollow.radius) {
            const correction = SteeringBehaviours.seek(entity, positionOnPath);
            steer.add(correction.multiplyScalar(2));
        }

        return steer;
    }

    update(dt) {
        const query = this.world.queryByComponents(
            PathFollow,
            Dynamics,
            Transform,
        );

        for (const e of query) {
            const iEntity = new EntityInterface(e);
            const pathFollow = e.get(PathFollow);

            const force = this.#reynolds(iEntity, pathFollow);

            iEntity.applyForce(force);
        }
    }
}

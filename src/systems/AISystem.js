import EntityManager from "../ecs/core/EntityManager";
import * as THREE from "three";
import {
    CollisionAvoid,
    Evade,
    Flee,
    Pursue,
    Seek,
    Separate,
    Wander,
} from "../scripts/behaviors/AIComponents";
import EntityInterface from "../scripts/entities/EntityInterface";
import { SteeringBehaviours } from "../js/ai/steering/SteeringBehaviours";
import { DebugVisuals } from "../js/debug/DebugVisuals";
import { Collider, Dynamics } from "../ecs/Components";
import { CollisionAvoidSteering } from "../js/ai/steering/CollisionAvoidSteering";
import Query from "../ecs/core/Query";
import { randFloat } from "three/src/math/MathUtils.js";

export default class AISystem {
    #temp1 = new THREE.Vector3();
    #temp2 = new THREE.Vector3();
    #temp3 = new THREE.Vector3();
    #temp4 = new THREE.Vector3();

    #subsystems = [
        this.#wander,
        this.#evade,
        this.#flee,
        this.#pursue,
        this.#seek,
        this.#collisionAvoid,
        this.#separate,
    ];

    /**
     *
     * @param {EntityManager} world
     * @param {DebugVisuals} debug
     */
    constructor(world, debug) {
        this.world = world;
        this.debug = debug;
    }

    #collisionAvoid(dt) {
        const avoidanceQuery = this.world.queryByComponents(
            CollisionAvoid,
            Dynamics,
        );
        const objectQuery = this.world.queryByComponents(Collider);
        const objects = Array.from(objectQuery).map((entity) => {
            const iEntity = new EntityInterface(entity);
            iEntity.radius =
                entity
                    .get(Collider)
                    .shapes.find((shape) => shape.type === "circle")?.radius ??
                1;

            return iEntity;
        });

        for (const entity of avoidanceQuery) {
            const iEntity = new EntityInterface(entity);
            const avoid = entity.get(CollisionAvoid);

            const velocity = this.#temp3.copy(iEntity.velocity);
            const endVector = this.#temp1.copy(iEntity.position);
            endVector.addScaledVector(velocity, avoid.lookAheadTime);

            const force = this.#temp2.set(0, 0, 0);

            force.add(
                CollisionAvoidSteering.roundMany(
                    iEntity,
                    endVector,
                    objects,
                    avoid.avoidDistance,
                    this.debug,
                    "AISystem-CollisionAvoid-Front",
                ),
            );

            velocity
                .setLength(avoid.whiskerLength)
                .applyEuler(new THREE.Euler(0, avoid.whiskerAngle, 0));

            endVector.copy(iEntity.position).add(velocity);

            force.add(
                CollisionAvoidSteering.roundMany(
                    iEntity,
                    endVector,
                    objects,
                    avoid.avoidDistance,
                    this.debug,
                    "AISystem-CollisionAvoid-Left",
                ),
            );

            velocity.applyEuler(new THREE.Euler(0, -2 * avoid.whiskerAngle, 0));
            endVector.copy(iEntity.position).add(velocity);

            force.add(
                CollisionAvoidSteering.roundMany(
                    iEntity,
                    endVector,
                    objects,
                    avoid.avoidDistance,
                    this.debug,
                    "AISystem-CollisionAvoid-Right",
                ),
            );

            iEntity.applyForce(force);
        }
    }

    #wander(dt) {
        const query = this.world.queryByComponents(Wander);

        for (const entity of query) {
            const iEntity = new EntityInterface(entity);
            const wander = entity.get(Wander);

            iEntity.wanderAngle = wander.wanderAngle;

            const force = SteeringBehaviours.wander(
                iEntity,
                wander.distance,
                wander.radius,
                wander.angle,
            );
            wander.wanderAngle = iEntity.wanderAngle;

            iEntity.applyForce(force);
        }
    }

    #seek(dt) {
        for (const entity of this.world.queryByComponents(Seek)) {
            const iEntity = new EntityInterface(entity);
            const seek = entity.get(Seek);

            const force = SteeringBehaviours.seek(iEntity, seek.target);

            iEntity.applyForce(force);
        }
    }

    #flee(dt) {
        for (const entity of this.world.queryByComponents(Flee)) {
            const iEntity = new EntityInterface(entity);
            const flee = entity.get(Flee);

            const force = SteeringBehaviours.flee(iEntity, flee.target);

            iEntity.applyForce(force);
        }
    }

    #pursue(dt) {
        for (const entity of this.world.queryByComponents(Pursue)) {
            const iEntity = new EntityInterface(entity);
            const pursue = entity.get(Pursue);

            const force = SteeringBehaviours.pursue(
                iEntity,
                pursue.target,
                pursue.lookahead,
            );

            iEntity.applyForce(force);
        }
    }

    #separate(dt) {
        for (const entity of this.world.queryByComponents(Separate)) {
            const iEntity = new EntityInterface(entity);
            const separate = entity.get(Separate);

            for (const [comp, radius] of separate.separationMap) {
                const query = this.world.queryByComponents(comp);
                this.#separateIteration(iEntity, query, radius);
            }
        }
    }

    /**
     *
     * @param {EntityInterface} entity
     * @param {Query} query
     * @param {number} radius
     */
    #separateIteration(entity, query, radius) {
        let count = 0;
        let steer = this.#temp1.set(0, 0, 0);

        for (let other of query) {
            if (other.id === entity.entity.id) continue;

            const iOther = new EntityInterface(other);
            const offset = entity.position.clone().sub(iOther.position);
            const distance = offset.length();

            // Resolves 0 distance edge case
            const separation = Math.max(distance, 0.01);

            if (distance === 0) {
                const angle = randFloat(0, Math.PI * 2);
                offset.set(Math.cos(angle), 0, Math.sin(angle));
            }

            if (distance < radius) {
                offset.setLength(1 / separation);
                steer.add(offset);
                count++;
            }
        }

        if (count > 0) {
            steer.divideScalar(count);
            steer.setLength(entity.topSpeed);
            steer.sub(entity.velocity);
        }

        entity.applyForce(steer);
    }

    #evade(dt) {
        for (const entity of this.world.queryByComponents(Evade)) {
            const iEntity = new EntityInterface(entity);
            const evade = entity.get(Evade);

            const force = SteeringBehaviours.evade(
                iEntity,
                evade.target,
                evade.lookahead,
            );

            iEntity.applyForce(force);
        }
    }

    update(dt) {
        for (const subsystem of this.#subsystems) {
            subsystem.call(this, dt);
        }
    }
}

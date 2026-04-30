import { Vector3 } from "three";
import { Dynamics, Transform } from "../ecs/Components";

export default class MovementIntent {
    /**
     *
     * @param {Dynamics} dynamics
     * @param {Transform} transform
     * @param {Vector3} target
     * @returns
     */
    static moveTowards(dynamics, transform, target) {
        const desired = target.clone().sub(transform.position);
        desired.setLength(dynamics.topSpeed);

        const force = desired.sub(dynamics.velocity);
        this.applyForce(dynamics, force);
    }

    /**
     *
     * @param {Dynamics} dynamics
     * @param {Vector3} force
     */
    static applyForce(dynamics, force) {
        force.clampLength(0, dynamics.maxForce);
        const a = force.clone().divideScalar(dynamics.mass);
        dynamics.acceleration.add(a);
    }

    /**
     *
     * @param {Dynamics} dynamics
     * @param {Transform} transform
     * @param {Vector3} target
     * @param {Number} radius
     * @param {Number} epsilon
     * @returns
     */
    static arrive(dynamics, transform, target, radius, epsilon = 1) {
        const desired = target.clone().sub(transform.position);
        const distance = desired.length();

        // If the distance is REALLY close
        // Then stop
        if (distance < epsilon) {
            const force = dynamics.velocity
                .clone()
                .multiplyScalar(-dynamics.maxForce);
            this.applyForce(dynamics, force);
            return;
        }

        let speed = dynamics.topSpeed;
        if (distance < radius) {
            speed *= distance / radius;
        }

        desired.setLength(speed);

        const steer = desired.sub(dynamics.velocity);
        this.applyForce(dynamics, steer);
    }
}

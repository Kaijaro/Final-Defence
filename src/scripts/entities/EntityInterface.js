import { Dynamics, Mesh, Renderable, Transform } from "../../ecs/Components";
import Entity from "../../ecs/core/Entity";
import * as THREE from "three";

export default class EntityInterface {
    /**
     * Wrapper class that allows an ECS entity to be used in place of entities done in class
     * @param {Entity} entity
     */
    constructor(entity) {
        this.entity = entity;
    }

    get velocity() {
        return this.entity.get(Dynamics).velocity;
    }

    get acceleration() {
        return this.entity.get(Dynamics).acceleration;
    }

    get topSpeed() {
        return this.entity.get(Dynamics).topSpeed;
    }

    get mass() {
        return this.entity.get(Dynamics).mass;
    }

    get friction() {
        return this.entity.get(Dynamics).friction;
    }

    get maxForce() {
        return this.entity.get(Dynamics).maxForce;
    }

    get position() {
        return this.entity.get(Transform).position;
    }

    get scale() {
        return this.entity.get(Transform).scale;
    }

    get mesh() {
        return this.entity.get(Renderable).object;
    }

    hasMesh() {
        return Boolean(this.entity.get(Renderable)?.object);
    }

    /**
     *
     * @param {THREE.ColorRepresentation} color
     */
    setColor(color) {
        this.entity.get(Mesh).setColor(color);
    }

    /**
     *
     * @param {THREE.Vector3} force
     */
    applyForce(force) {
        const dynamics = this.entity.get(Dynamics);

        force.clampLength(0, dynamics.maxForce);
        const acceleration = force.clone().divideScalar(dynamics.mass);
        dynamics.acceleration.add(acceleration);
    }
}

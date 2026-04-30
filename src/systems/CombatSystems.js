import { Vector3 } from "three";
import {
    Dynamics,
    Lifespan,
    Mesh,
    Renderable,
    Transform,
} from "../ecs/Components";
import EntityManager from "../ecs/core/EntityManager";
import {
    Attack,
    AttackVFX,
    Health,
    Targeting,
} from "../scripts/behaviors/UnitComponents";
import Entity from "../ecs/core/Entity";
import EntityInterface from "../scripts/entities/EntityInterface";
import * as THREE from "three";
import EntityBuilder from "../scripts/entities/EntityBuilder";
import { HealthBar, HealthBarView } from "../scripts/ui/world/HealthBar";

export class TargetSystem {
    /**
     *
     * @param {EntityManager} world
     */
    constructor(world, pollingRate = 0) {
        this.world = world;
        this.pollingRate = pollingRate;
        this.currentPoll = pollingRate;
    }

    update(dt) {
        this.currentPoll -= dt;
        if (this.currentPoll > 0) return;
        this.currentPoll += this.pollingRate;

        for (const e of this.world.queryByComponents(Targeting)) {
            const targeting = e.get(Targeting);
            const nearest = this.findNearest(
                e.get(Transform).position,
                targeting,
                e,
            );

            targeting.target = nearest.inRange ? nearest.target : null;
        }
    }

    /**
     *
     * @param {Vector3} origin
     * @param {Targeting} targeting
     * @param {Entity} self
     */
    findNearest(origin, targeting, self) {
        const result = {
            target: null,
            distance: Infinity,
            inRange: false,
        };

        for (const candidate of this.world.queryByComponents(
            targeting.targetClass,
        )) {
            if (candidate.id === self.id) continue;

            const candidatePosition = candidate.get(Transform).position;
            const distance = origin.distanceToSquared(candidatePosition);

            if (distance < targeting.rangeSqr && distance < result.distance) {
                result.target = candidate;
                result.distance = distance;
                result.inRange = true;
            }
        }

        return result;
    }
}

export class AttackSystem {
    /**
     *
     * @param {EntityManager} world
     */
    constructor(world) {
        this.world = world;
    }

    update(dt) {
        for (const e of this.world.queryByComponents(Attack, Targeting)) {
            if (!this.validate(e)) continue;

            const targeting = e.get(Targeting);
            const attack = e.get(Attack);

            attack.timeSinceLastAttack += dt;

            if (attack.timeSinceLastAttack >= attack.cooldown) {
                attack.timeSinceLastAttack = 0;

                this.#attack(attack, e, targeting.target);
            }
        }
    }

    /**
     * @param {Attack} attack
     * @param {Entity} attacker
     * @param {Entity} target
     */
    #attack(attack, attacker, target) {
        const targetHealth = target.get(Health);
        targetHealth.current -= attack.damage;

        this.world.createEntity(
            new AttackVFX(
                attacker.get(Transform).position.clone(),
                target.get(Transform).position.clone(),
            ),
        );

        // Apply knock back
        if (attacker.has(Dynamics)) {
            const iAttacker = new EntityInterface(attacker);
            const iTarget = new EntityInterface(target);
            const direction = iAttacker.position.clone().sub(iTarget.position);

            iAttacker.position.add(direction.setLength(0.25));
            iAttacker.applyForce(direction.setLength(10));
        }
    }

    /**
     *
     * @param {Entity} entity
     */
    validate(entity) {
        const targeting = entity.get(Targeting);
        if (!targeting.target) return false;
        if (!targeting.target.exists) {
            targeting.target = null;
            return false;
        }
        const pos = entity.get(Transform).position;
        const targetPos = targeting.target.get(Transform).position;

        if (pos.distanceToSquared(targetPos) > targeting.rangeSqr) {
            targeting.target = null;
            return false;
        }

        if (!targeting.target.has(Health)) return false;

        return true;
    }
}

export class HealthSystem {
    /**
     *
     * @param {EntityManager} world
     */
    constructor(world) {
        this.world = world;
    }

    update(dt) {
        for (const e of this.world.queryByComponents(Health)) {
            const health = e.get(Health);

            if (health.current <= 0) {
                // Kills entity
                // Currently, this is deferred until the start of the next frame
                e.delete();
            }
        }
    }
}

class BulletVFXData {
    /**
     *
     * @param {THREE.Mesh} bulletModel
     * @param {THREE.Vector3} origin
     * @param {THREE.Vector3} direction
     * @param {Number} distance
     */
    constructor(bulletModel, origin, direction, distance) {
        this.mesh = bulletModel;
        this.origin = origin;
        this.direction = direction;
        this.distance = distance;
    }
}

export class AttackVisualizerSystem {
    /**
     *
     * @param {EntityManager} world
     */
    constructor(world) {
        this.world = world;

        this.world.subscribeComponentAdded(AttackVFX, (e, vfx) => {
            const direction = vfx.to.clone().sub(vfx.from);
            const distance = direction.length();
            direction.normalize();

            const parentMesh = new THREE.Group();

            const attackGeometry = new THREE.CylinderGeometry(0.1, 0.02, 0.8);

            const attackMaterial = new THREE.MeshStandardMaterial({
                color: 0xffff88,
                emissive: 0xffff88,
                emissiveIntensity: 2,
                transparent: true,
                opacity: 0.8,
            });
            const mesh = new THREE.Mesh(attackGeometry, attackMaterial);
            mesh.position.copy(vfx.from);
            mesh.quaternion.setFromUnitVectors(
                new THREE.Vector3(0, 1, 0),
                direction.clone(),
            );
            parentMesh.add(mesh);

            const builder = new EntityBuilder(this.world);
            builder.add(new Mesh({ mesh: parentMesh }));
            builder.add(new Transform({ position: new THREE.Vector3() }));
            builder.add(new Renderable());
            builder.add(new Lifespan(0.1));
            builder.add(new BulletVFXData(mesh, vfx.from, direction, distance));
            builder.build();

            e.delete();
        });
    }

    update(dt) {
        for (const e of this.world.queryByComponents(BulletVFXData)) {
            const lifespan = e.get(Lifespan);
            const bullet = e.get(BulletVFXData);
            const progress = 1 - lifespan.remainingTime / lifespan.lifespan;

            bullet.mesh.position.copy(
                bullet.origin
                    .clone()
                    .add(
                        bullet.direction
                            .clone()
                            .multiplyScalar(progress * bullet.distance),
                    ),
            );
        }
    }
}

export class HealthBarSystem {
    /**
     *
     * @param {EntityManager} world
     * @param {THREE.Camera} camera
     * @param {THREE.Scene} scene
     */
    constructor(world, camera, scene) {
        this.world = world;
        this.camera = camera;
        this.scene = scene;

        this.cache = new Map();

        this.world.subscribeComponentAdded(Health, (e, health) => {
            if (e.has(HealthBar) || this.cache.has(e.id)) return;
            const view = new HealthBarView();
            this.cache.set(e.id, view);

            this.scene.add(view.object);

            e.add(new HealthBar());
            e.get(HealthBar).ui = view;
        });

        this.world.subscribeComponentRemoved(Health, (e) => {
            if (e.has(HealthBar) && !e.exists) {
                e.get(HealthBar).ui.dispose();
                this.cache.delete(e.id);
            }
        });
    }

    update(dt) {
        const cameraPos = this.camera.position;
        const temp = new THREE.Vector3();

        for (const e of this.world.queryByComponents(Health, HealthBar, Mesh)) {
            const health = e.get(Health);
            const bar = e.get(HealthBar);
            const mesh = e.get(Mesh).mesh;

            const ui = bar.ui;

            ui.setHealth(health.current, health.max);

            mesh.getWorldPosition(temp);
            ui.setPosition(temp);

            // const distance = cameraPos.distanceTo(temp);
            // const scale = THREE.MathUtils.clamp(10 / distance, 0.3, 1.5);

            // // ui.setScale(scale);
        }
    }
}

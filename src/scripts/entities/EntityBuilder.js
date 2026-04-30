import {
    Dynamics,
    Renderable,
    Transform,
    Mesh,
    Collider,
    BoundingBox2D,
} from "../../ecs/Components";
import EntityManager from "../../ecs/core/EntityManager";
import * as THREE from "three";
import { CircleShape } from "../../unused/geometry/collision";
import { ObstructionComp, Tile } from "../maps/TileLevel";
import {
    Attack,
    Base,
    EnemyUnit,
    FriendlyUnit,
    Health,
    LookAtPivot,
    Spawner,
    SpawnerTargetTag,
    Targeting,
    TowerTag,
    UnitBehaviour,
} from "../behaviors/UnitComponents";
import { Separate } from "../behaviors/AIComponents";
import AssetLoader from "../../engine/AssetLoader";
import { Tower } from "./Towers";
import { EntityLabel } from "../ui/world/EntityLabel";
import { EconomySource } from "../domain/Economy";

/**
 * Builder object for making various composed entities
 *
 * This is used because adding and removing components from entities is rather expensive
 * so this builder is used to compose an object before being added to the world
 *
 */
export default class EntityBuilder {
    #components = new Set();

    /**
     *
     * @param {EntityManager} world
     */
    constructor(world) {
        this.world = world;
    }

    build() {
        return this.world.createEntity(...this.#components);
    }

    add(...components) {
        components.forEach((comp) => this.#components.add(comp));

        return this;
    }

    /**
     * @template T
     * @param {new (...args: any[]) => T} componentClass
     * @returns {T?}
     */
    get(componentClass) {
        for (const comp of this.#components) {
            if (comp instanceof componentClass) {
                return comp;
            }
        }
    }

    createRound({
        position = new THREE.Vector3(0, 0, 0),
        scale = new THREE.Vector3(1, 1, 1),
        color = "red",
        radius = 1,
    } = {}) {
        this.#components.add(new Transform({ position, scale }));

        const cylinderMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(
                (radius * scale.x) / 2,
                (radius * scale.x) / 2,
                scale.y,
                32,
            ),
            new THREE.MeshBasicMaterial({ color }),
        );

        cylinderMesh.rotateX(Math.PI / 2);

        const parentMesh = new THREE.LineSegments(
            new THREE.WireframeGeometry(new THREE.BoxGeometry(1, 1, 1)),
            new THREE.LineBasicMaterial({
                depthWrite: false,
                transparent: true,
                opacity: 0.5,
            }),
        );

        parentMesh.add(cylinderMesh);

        this.#components.add(
            new Mesh({
                mesh: parentMesh,
                rotation: new THREE.Euler(Math.PI / 2, 0, 0),
            }),
        );

        this.#components.add(new Renderable());
        this.#components.add(
            new Collider(new CircleShape((radius * scale.x) / 2)),
        );

        return this;
    }

    createDynamic({
        velocity = new THREE.Vector3(0, 0, 0),
        acceleration = new THREE.Vector3(0, 0, 0),
        topSpeed = 5,
        mass = 1,
        friction = 1.0,
        maxForce = 15,
        position = new THREE.Vector3(0, 0, 0),
        scale = new THREE.Vector3(1, 1, 1),
        mesh = null,
        color = "red",
    } = {}) {
        this.#components.add(new Transform({ position, scale }));
        this.#components.add(
            new Dynamics({
                velocity,
                acceleration,
                topSpeed,
                mass,
                friction,
                maxForce,
            }),
        );
        this.#components.add(
            new Mesh({
                geometry: new THREE.ConeGeometry(0.5, 1, 30),
                rotation: new THREE.Euler(Math.PI / 2, 0, 0),
                color,
                mesh,
            }),
        );

        this.#components.add(new Renderable());

        return this;
    }

    /**
     *
     * @param {Tile} tile
     */
    createUnitOn(tile, isEnemy = true, {} = {}) {
        if (!tile) return this;
        this.createDynamic({
            position: tile.top.add(new THREE.Vector3(0, 0.5, 0)),
            friction: 0.99,
            color: isEnemy ? "orange" : "cyan",
        });

        const tank = isEnemy
            ? AssetLoader.get("Tank-Enemy")
            : AssetLoader.get("Tank-Friendly");

        tank.rotateX(-Math.PI / 2);

        const parentMesh = new THREE.Group();
        const mesh = this.get(Mesh);

        const pivot = tank.getObjectByName("TankPivot");
        this.add(new LookAtPivot(pivot));

        parentMesh.add(tank);

        mesh.mesh = parentMesh;

        this.add(isEnemy ? new EnemyUnit() : new FriendlyUnit());

        this.add(
            new Separate()
                .add(ObstructionComp, 1.5)
                .add(EnemyUnit, 2)
                .add(FriendlyUnit, 2),
        );

        this.add(new UnitBehaviour());

        this.add(new Health({ max: 5 }));
        this.add(
            new Targeting(isEnemy ? FriendlyUnit : EnemyUnit, { range: 10 }),
        );
        this.add(new Attack({ damage: 2, cooldown: 0.75 }));

        this.add(new BoundingBox2D({ sizeX: 0.1, sizeZ: 0.1 }));
        return this;
    }

    /**
     *
     * @param {Tile} tile
     */
    createStrongUnitOn(tile, isEnemy = true, {} = {}) {
        if (!tile) return this;
        this.createDynamic({
            position: tile.top.add(new THREE.Vector3(0, 0.5, 0)),
            friction: 0.99,
            topSpeed: 2.5,
            color: isEnemy ? "orange" : "cyan",
        });

        const tank = isEnemy
            ? AssetLoader.get("Tank-Enemy")
            : AssetLoader.get("Tank-Friendly");

        tank.rotateX(-Math.PI / 2);
        tank.scale.set(1.5, 1.5, 1.75);
        tank.position.add(new THREE.Vector3(0, 0, -0.25));
        const parentMesh = new THREE.Group();
        const mesh = this.get(Mesh);

        const pivot = tank.getObjectByName("TankPivot");
        this.add(new LookAtPivot(pivot));

        parentMesh.add(tank);

        mesh.mesh = parentMesh;

        this.add(isEnemy ? new EnemyUnit() : new FriendlyUnit());

        this.add(
            new Separate()
                .add(ObstructionComp, 1.5)
                .add(EnemyUnit, 2)
                .add(FriendlyUnit, 2),
        );

        this.add(new UnitBehaviour());

        this.add(new Health({ max: 20 }));
        this.add(
            new Targeting(isEnemy ? FriendlyUnit : EnemyUnit, { range: 15 }),
        );
        this.add(new Attack({ damage: 10, cooldown: 2.5 }));

        this.add(new BoundingBox2D({ sizeX: 0.1, sizeZ: 0.1 }));
        return this;
    }

    /**
     *
     * @param {Tile} tile
     */
    createTowerOn(tile, isEnemy = true, {} = {}) {
        if (!tile) return this;

        this.add(
            new Transform({
                position: tile.top.add(new THREE.Vector3(0, 0.5, 0)),
            }),
        );
        this.add(new Renderable());

        const turret = AssetLoader.get(
            isEnemy ? "Turret-Enemy" : "Turret",
        ).rotateX(-Math.PI / 2);
        const parentMesh = new THREE.Group();

        const pivot = turret.getObjectByName("Turret-Pivot");
        this.add(new LookAtPivot(pivot));
        32;
        parentMesh.add(turret);

        this.add(
            new Mesh({
                mesh: parentMesh,
                rotation: new THREE.Euler(Math.PI / 2, 0, 0),
            }),
        );

        this.add(isEnemy ? new EnemyUnit() : new FriendlyUnit());

        this.add(new UnitBehaviour());
        this.add(new TowerTag());
        this.add(new Health({ max: 50 }));
        this.add(
            new Targeting(isEnemy ? FriendlyUnit : EnemyUnit, { range: 22 }),
        );
        this.add(new Attack({ damage: 0.3, cooldown: 0.3 }));

        this.add(new BoundingBox2D({ sizeX: 0.5, sizeZ: 0.5 }));
        return this;
    }

    /**
     * @param {number} gridSize
     * @param {THREE.Vector3} position
     * @param {boolean} isEnemy
     */
    buildBase(
        gridSize,
        position,
        isEnemy,
        { health = 100, cashPerInterval = 100, intervalInSeconds = 5 } = {},
    ) {
        this.add(new Renderable());
        this.add(new Transform({ position }));

        this.add(new ObstructionComp());
        this.add(
            new BoundingBox2D({
                sizeX: gridSize,
                sizeZ: gridSize,
            }),
        );
        this.add(new Base());
        this.add(new Health({ max: health }));

        if (isEnemy) {
            this.add(new EnemyUnit());
            this.add(new Spawner());
        } else {
            this.add(new FriendlyUnit());
            this.add(new SpawnerTargetTag());
            this.add(new TowerTag());
            this.add(
                new EconomySource({
                    cashPerInterval,
                    intervalInSeconds,
                }),
            );
        }

        this.add(new EntityLabel(isEnemy ? "Attack" : "Defend"));

        const mesh = AssetLoader.get(isEnemy ? "Base-Enemy" : "Base-Friendly");

        this.add(
            new Mesh({
                mesh,
            }),
        );

        return this;
    }
}

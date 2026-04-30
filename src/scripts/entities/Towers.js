import { SkeletonUtils } from "three/examples/jsm/Addons.js";
import { Mesh, Renderable, Transform } from "../../ecs/Components";
import EntityManager from "../../ecs/core/EntityManager";
import AssetLoader from "../../engine/AssetLoader";
import {
    Attack,
    FriendlyUnit,
    Health,
    SpawnerTargetTag,
    Targeting,
    TowerTag,
} from "../behaviors/UnitComponents";
import { EconomySource } from "../domain/Economy";
import { Tile } from "../maps/TileLevel";
import EntityBuilder from "./EntityBuilder";
import * as THREE from "three";

/**
 * Tower objects used by the placement controller that builds previews and tower components
 */
export class Tower {
    constructor({ cost = 100 } = {}) {
        if (new.target == Tower) {
            throw new Error("Can't construct abstract class Tower");
        }

        this.cost = cost;
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    build(world, tile) {
        throw new Error("Build not defined on sub class");
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    buildPreview(world, tile) {
        throw new Error("Build not defined on sub class");
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    _previewBase(world, tile) {
        const builder = new EntityBuilder(world);

        builder.add(
            new Transform({
                position: tile.top.add(new THREE.Vector3(0, 0.5, 0)),
            }),
        );

        builder.add(new Renderable());

        const material = new THREE.LineBasicMaterial({
            opacity: 0.75,
            transparent: true,
            depthWrite: false,
        });

        return [builder, material];
    }
}

/**
 * High dps and mobile
 * low range and hp
 *
 * DPS: 1.5 / 0.75 (2)
 * HP: 5
 * Range: 10
 *
 */
export class LightTank extends Tower {
    constructor() {
        super({ cost: 250 });
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    build(world, tile) {
        const builder = new EntityBuilder(world);
        builder.createUnitOn(tile, false);

        return builder.build();
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    buildPreview(world, tile) {
        const [builder, material] = this._previewBase(world, tile);

        const mesh = AssetLoader.get("Tank-Friendly");

        mesh.traverse((child) => {
            if (child.isMesh) {
                child.material = new THREE.MeshBasicMaterial({
                    color: 0xffffff,
                    wireframe: true,
                });
            }
        });

        builder.add(new Mesh({ mesh }));

        return builder.build();
    }
}

/**
 * Higher Range, Attack and Hp
 *
 * Lower Speed and Attack rate,
 *
 * DPS: 10 / 2.5 (4)
 * HP: 20
 * Range: 15
 *
 */
export class HeavyTank extends Tower {
    constructor() {
        super({ cost: 750 });
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    build(world, tile) {
        const builder = new EntityBuilder(world);
        builder.createStrongUnitOn(tile, false);

        return builder.build();
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    buildPreview(world, tile) {
        const [builder, material] = this._previewBase(world, tile);

        const mesh = AssetLoader.get("Tank-Friendly");

        mesh.traverse((child) => {
            if (child.isMesh) {
                child.material = new THREE.MeshBasicMaterial({
                    color: 0xffffff,
                    wireframe: true,
                });
            }
        });

        mesh.scale.set(1.75, 1, 1.75);

        builder.add(new Mesh({ mesh }));

        return builder.build();
    }
}

/**
 * Stronger fortification
 *
 * High range and Hp
 * Stationary
 *
 * DPS: .3 / .3 (1)
 * HP: 50
 * Range: 22
 *
 */
export class HeavyTurret extends Tower {
    constructor() {
        super({ cost: 1000 });
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    build(world, tile) {
        const builder = new EntityBuilder(world);
        builder.createTowerOn(tile, false);

        return builder.build();
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    buildPreview(world, tile) {
        const [builder, material] = this._previewBase(world, tile);

        const turret = AssetLoader.get("Turret");

        turret.traverse((child) => {
            if (child.isMesh) {
                child.material = new THREE.MeshBasicMaterial({
                    color: 0xffffff,
                    wireframe: true,
                });
            }
        });

        builder.add(
            new Mesh({
                mesh: turret,
            }),
        );

        return builder.build();
    }
}

/**
 * Allows for income generation
 *
 * Only placable on oil and is targeted by enemies
 *
 * HP: 15
 * Return on Investment: 25s
 *
 */
export class OilRig extends Tower {
    constructor() {
        super({ cost: 750 });
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    build(world, tile) {
        const builder = new EntityBuilder(world);

        builder.add(
            new Transform({
                position: tile.top.add(new THREE.Vector3(0, 0.5, 0)),
            }),
        );

        const mesh = AssetLoader.get("Pump");

        builder.add(new Renderable());
        builder.add(new Mesh({ mesh }));
        builder.add(new Health({ max: 15 }));
        builder.add(new FriendlyUnit());
        builder.add(new TowerTag());

        builder.add(
            new EconomySource({
                cashPerInterval: 50,
                intervalInSeconds: 2,
            }),
        );

        builder.add(new SpawnerTargetTag());

        return builder.build();
    }

    /**
     *
     * @param {EntityManager} world
     * @param {Tile} tile
     */
    buildPreview(world, tile) {
        const [builder, material] = this._previewBase(world, tile);

        const mesh = AssetLoader.get("Pump");

        mesh.traverse((child) => {
            if (child.isMesh) {
                child.material = new THREE.MeshBasicMaterial({
                    color: 0xffffff,
                    wireframe: true,
                });
            }
        });

        builder.add(
            new Mesh({
                mesh: mesh,
            }),
        );

        return builder.build();
    }
}

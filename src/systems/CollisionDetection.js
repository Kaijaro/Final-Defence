import EntityManager from "../ecs/core/EntityManager";
import * as THREE from "three";
import {
    BoundingBox2D,
    Dynamics,
    Renderable,
    Transform,
} from "../ecs/Components";
import { TileLevel } from "../scripts/maps/TileLevel";
import EntityInterface from "../scripts/entities/EntityInterface";
import Entity from "../ecs/core/Entity";
import HighlightController from "../controllers/HighlightController";
import { FriendlyUnit } from "../scripts/behaviors/UnitComponents";

export default class CollisionDetection {
    /**
     *
     * @param {EntityManager} world
     * @param {TileLevel} map
     */
    constructor(world, map, debug = false) {
        this.world = world;
        this.level = map;
        this.debug = debug;

        this.highlighter = new HighlightController(this.world);
    }

    update(dt) {
        if (this.debug) {
            this.highlighter.clearHighlights();

            for (const e of this.world.queryByComponents(BoundingBox2D)) {
                this.#visualizeBB(e, e.get(BoundingBox2D));
            }
        }

        for (const e of this.world.queryByComponents(BoundingBox2D, Dynamics)) {
            const iEntity = new EntityInterface(e);
            const bb = e.get(BoundingBox2D);

            const tiles = this.level.queryNear(iEntity.position);

            if (this.debug) {
                tiles.forEach((tile) =>
                    this.highlighter.highlight(tile.entity),
                );
            }

            const objects = tiles
                .filter((tile) => tile.occupants.size !== 0)
                .map((tile) => Array.from(tile.occupants.values()))
                .flat();

            this.detectCollision(e, objects);
        }
    }

    /**
     *
     * @param {Entity} entity
     * @param {Entity[]} others
     */
    detectCollision(entity, others) {
        if (!entity.has(BoundingBox2D)) return;
        const entityT = entity.get(Transform);
        const entityBB = entity.get(BoundingBox2D);

        const directionSign = entityT.position
            .clone()
            .sub(entityT.lastPosition);

        directionSign.setX(
            directionSign.x ? directionSign.x / Math.abs(directionSign.x) : 0,
        );
        directionSign.setZ(
            directionSign.z ? directionSign.z / Math.abs(directionSign.z) : 0,
        );

        const adjustment = new THREE.Vector3();

        for (const other of others) {
            if (!entity.has(BoundingBox2D) || !other.has(BoundingBox2D))
                continue;
            if (entity.id === other.id) continue;

            const otherBB = other.get(BoundingBox2D);
            const otherT = other.get(Transform);

            const overlapNow = this.#getOverlap(
                entityT.position,
                otherT.position,
                entityBB,
                otherBB,
            );

            if (!this.#isOverlapColliding(overlapNow)) continue;

            if (overlapNow.x < overlapNow.y) {
                adjustment.x += -directionSign.x * overlapNow.x;
            } else {
                adjustment.z += -directionSign.z * overlapNow.y;
            }
        }

        entityT.position.add(adjustment);
    }

    /**
     *
     * @param {THREE.Vector3} posA
     * @param {THREE.Vector3} posB
     * @param {BoundingBox2D} boxA
     * @param {BoundingBox2D} boxB
     */
    #getOverlap(posA, posB, boxA, boxB) {
        const dx = Math.abs(posA.x + boxA.offset.x - (posB.x + boxB.offset.x));
        const dy = Math.abs(posA.z + boxA.offset.y - (posB.z + boxB.offset.y));

        return new THREE.Vector2(
            boxA.halfSize.x + boxB.halfSize.x - dx,
            boxA.halfSize.y + boxB.halfSize.y - dy,
        );
    }

    /**
     *
     * @param {Vector2} overlap
     */
    #isOverlapColliding(overlap) {
        return overlap.x > 0 && overlap.y > 0;
    }

    /**
     * @param {Entity} entity
     * @param {BoundingBox2D} bb
     */
    #visualizeBB(entity, bb) {
        if (bb.visualized) return;
        if (!entity.has(Renderable)) {
            bb.visualized = true;
            return;
        }

        const renderable = entity.get(Renderable);
        if (!renderable.object) return;

        const geometry = new THREE.WireframeGeometry(
            new THREE.BoxGeometry(bb.size.x, bb.size.y, 1),
        );
        const material = new THREE.LineBasicMaterial({
            depthWrite: false,
            transparent: true,
            opacity: 0.5,
        });

        const mesh = new THREE.LineSegments(geometry, material);
        renderable.object.add(mesh);

        bb.visualized = true;
        bb.visualizedMesh = mesh;
    }
}

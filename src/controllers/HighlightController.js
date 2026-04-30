import { Mesh, MeshHighlight, Transform } from "../ecs/Components";
import Entity from "../ecs/core/Entity";
import * as THREE from "three";
import EntityManager from "../ecs/core/EntityManager";
import { TileRendererComponent } from "../scripts/maps/TileLevelRenderer";

/**
 * @typedef {Object} HighlightOptions
 * @property {THREE.ColorRepresentation} [color]
 * @property {number} [opacity]
 */

/**
 * Controller that allows for highlighting of tiles
 *
 * Currently used for the selection preview
 */
export default class HighlightController {
    /** @type {Map<Entity, number>} */
    highlighted = new Map();

    /** @type {Map<Entity, number>} */
    entityToInstance = new Map();

    /** @type {number[]} */
    freeList = [];

    nextInstanceId = 0;

    /**
     * @param {EntityManager} world
     * @param {number} [MAX_HIGHLIGHTS=5000]
     */
    constructor(world, { MAX_HIGHLIGHTS = 5000, opacity = 0.2 } = {}) {
        this.world = world;

        this.mesh = new THREE.InstancedMesh(
            new THREE.BoxGeometry(1, 1, 1),
            new THREE.MeshBasicMaterial({
                transparent: true,
                opacity: opacity,
                depthWrite: false,
            }),
            MAX_HIGHLIGHTS,
        );

        /** Prevents Objects from being culled when looking away from the origin as the bounding volume isn't set */
        this.mesh.frustumCulled = false;

        this.mesh.instanceColor = new THREE.InstancedBufferAttribute(
            new Float32Array(this.mesh.count * 3),
            3,
        );

        const dummy = new THREE.Object3D();
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();

        for (let i = 0; i < this.mesh.count; i++) {
            this.mesh.setMatrixAt(i, dummy.matrix);
        }

        this.mesh.instanceMatrix.needsUpdate = true;

        this.world.scene.add(this.mesh);
    }

    /**
     * Clears all highlights and releases instance slots.
     */
    clearHighlights() {
        const dummy = new THREE.Object3D();
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();

        for (const [entity, instanceId] of this.highlighted.entries()) {
            this.mesh.setMatrixAt(instanceId, dummy.matrix);
            this.mesh.setColorAt(instanceId, new THREE.Color(0, 0, 0));

            this.freeList.push(instanceId);
            this.entityToInstance.delete(entity);
        }

        this.mesh.instanceMatrix.needsUpdate = true;

        this.highlighted.clear();
    }

    /**
     * Highlights a single entity, clearing others.
     * Clears all highlights if entity is null.
     *
     * @param {Entity|null} entity
     * @param {HighlightOptions} [options]
     */
    highlightSingle(entity, options = {}) {
        if (!entity) return this.clearHighlights();
        if (this.highlighted.size === 1 && this.isHighlighted(entity)) return;

        this.clearHighlights();
        this.highlight(entity, options);
    }

    /**
     * @param {Entity} entity
     * @returns {boolean}
     */
    isHighlighted(entity) {
        return this.highlighted.has(entity);
    }

    /**
     * @param {Entity} entity
     * @param {HighlightOptions} [options]
     *
     * @returns {number | null} instanceId
     */
    createHighlight(entity, options = {}) {
        let instanceId;

        if (this.nextInstanceId >= this.mesh.count) {
            console.warn("Highlight capacity exceeded");
            return null;
        }

        // reuse or allocate
        if (this.entityToInstance.has(entity)) {
            instanceId = this.entityToInstance.get(entity);
        } else {
            instanceId =
                this.freeList.length > 0
                    ? this.freeList.pop()
                    : this.nextInstanceId++;

            this.entityToInstance.set(entity, instanceId);
        }

        const transform = entity.get(Transform);
        const tileComp = entity.get(TileRendererComponent);
        const dummy = new THREE.Object3D();

        dummy.position.copy(transform.position);
        dummy.scale.set(1.01, tileComp.halfHeight * 2 + 0.01, 1.01);

        dummy.updateMatrix();

        this.mesh.setMatrixAt(instanceId, dummy.matrix);

        const finalColor = new THREE.Color(
            options.color ?? entity.get(MeshHighlight)?.color ?? "red",
        );

        this.mesh.setColorAt(instanceId, finalColor);

        this.mesh.instanceMatrix.needsUpdate = true;
        this.mesh.instanceColor.needsUpdate = true;

        return instanceId;
    }

    /**
     * @param {Entity} entity
     * @param {HighlightOptions} [options]
     */
    highlight(entity, options = {}) {
        if (this.isHighlighted(entity)) return;

        const instanceId = this.createHighlight(entity, options);
        if (instanceId !== null) {
            this.highlighted.set(entity, instanceId);
        }
    }
}

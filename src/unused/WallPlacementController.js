import { MeshHighlight } from "../ecs/Components";
import Entity from "../ecs/core/Entity";
import * as THREE from "three";

export default class WallPlacementController {
    /** @type {Set<Entity>} */
    highlighted = new Set();

    clearHighlights() {
        this.highlighted.forEach((e) => (e.get(MeshHighlight).visible = false));
        this.highlighted.clear();
    }

    /**
     *
     * Highlights a single entity, clearing other highlights if they exists
     * Clear highlights if nothing is passed in
     *
     * @param {Entity?} entity
     * @returns
     */
    highlightSingle(entity) {
        if (!entity) return this.clearHighlights();
        if (this.isHighlighted(entity) && this.highlighted.size === 1) return;

        this.clearHighlights();
        this.highlight(entity);
    }

    /**
     *
     * @param {Entity} entity
     * @returns
     */
    isHighlighted(entity) {
        return this.highlighted.has(entity);
    }

    /**
     *
     * @param {Entity} entity
     * @param {Object} [param1={}]
     * @param {THREE.ColorRepresentation?} param1.color highlight color
     * @param {number} param1.opacity highlight opacity
     */
    createHighlight(entity, { color, opacity } = {}) {
        entity.add(new MeshHighlight({ color, opacity, visible: false }));
    }

    /**
     *
     * @param {Entity} entity
     * @param {Object} [param1={}]
     * @param {THREE.ColorRepresentation?} param1.color optional default highlight color
     * @param {number} param1.opacity optional default highlight opacity
     */
    highlight(entity, { color, opacity } = {}) {
        if (this.isHighlighted(entity)) return;
        if (!entity.has(MeshHighlight))
            this.createHighlight(entity, { color, opacity });

        entity.get(MeshHighlight).visible = true;
        this.highlighted.add(entity);
    }
}

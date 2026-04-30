import Entity from "./Entity";

/**
 * Holds all enemies with a defined component structure
 */
export default class Archetype {
    /** @type {Entity[]} */
    entities = [];

    /** @type {Map<Number, Object[]>} */
    components = new Map();

    /**
     * @param {BigInt} signature Bitmask of components
     */
    constructor(signature) {
        this.signature = signature;
    }

    /**
     * Adds an entity to the archetype
     *
     * @param {Entity} entity
     * @param {Map<Number, Object>} componentData
     * @returns
     */
    addEntity(entity, componentData) {
        const index = this.entities.length;
        this.entities.push(entity);

        for (const [compIndex, array] of this.components) {
            array.push(componentData.get(compIndex));
        }

        return index;
    }

    /**
     * Removes an entity from the archetype
     *
     * @param {Number} index
     * @returns
     */
    removeEntity(index) {
        const last = this.entities.length - 1;
        const movedEntity = this.entities[last];

        this.entities[index] = movedEntity;
        this.entities.pop();

        for (const component of this.components.values()) {
            component[index] = component[last];
            component.pop();
        }

        return { movedEntity, newIndex: index };
    }

    /**
     * @param {number} index Dense index of entity
     *
     * @returns {Map<number, Object>} All the key value pairs of components owned by an entity
     */
    collectData(index) {
        const data = new Map();

        for (const [compId, array] of this.components) {
            data.set(compId, array[index]);
        }

        return data;
    }
}

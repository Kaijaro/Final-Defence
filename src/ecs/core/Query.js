import Archetype from "./Archetype";
import Entity from "./Entity";
import EntityManager from "./EntityManager";

export default class Query {
    /** @type {Set<Archetype>} */
    #cachedArchetypes = new Set();
    #cachedVersion = 0;

    /**
     *
     * @param {EntityManager} world
     * @param {BigInt} signature
     */
    constructor(world, signature) {
        this.world = world;
        this.signature = signature;
    }

    /**
     * Checks if there are any changes in the entity manager
     *
     * If there are, it'll refresh its cached values to prevent stale references
     *
     */
    #refreshCache() {
        if (this.world.archetypeVersion == this.#cachedVersion) return;
        this.#cachedVersion = this.world.archetypeVersion;

        // Add new archetypes to the cache
        for (const archetype of this.world.archetypes.values()) {
            if (
                !this.#cachedArchetypes.has(archetype) &&
                this.#match(archetype)
            ) {
                this.#cachedArchetypes.add(archetype);
            }
        }
    }

    /**
     *
     * @param {Archetype} archetype
     * @returns Whether the query should include the archetype
     *
     * For example, if the query signature is 0011, and the archetype is 1011, then 1011 & 0011 = 0011 (matches)
     */
    #match(archetype) {
        return (archetype.signature & this.signature) === this.signature;
    }

    /**
     * Iterator for queries
     *
     * @yields {Entity}
     */
    *[Symbol.iterator]() {
        this.#refreshCache();

        for (const archetype of this.#cachedArchetypes) {
            const size = archetype.entities.length;

            for (let i = 0; i < size; i++) {
                const entity = archetype.entities[i];
                if (!entity.exists) continue;

                yield entity;
            }
        }
    }

    /**
     * Alternative foreach iteration pattern
     *
     * @param {(entityView:Entity) => *} callback
     */
    forEach(callback) {
        this.#refreshCache();

        for (const archetype of this.#cachedArchetypes) {
            const size = archetype.entities.length;
            for (let i = 0; i < size; i++) {
                const entity = archetype.entities[i];
                if (!entity.exists) continue;

                callback(entity);
            }
        }
    }
}

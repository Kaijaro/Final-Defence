import Archetype from "./Archetype.js";
import ComponentRegistry from "./ComponentRegistry.js";
import Query from "./Query.js";
import Entity from "./Entity.js";

/**
 * Manager used for interacting with all entities
 */
export default class EntityManager {
    /** The next entity index */
    #next = 0;

    /**
     * Maps an entity id to its archetype location
     * and where it exists in that archetype
     *
     * @type {Map<Number, {archetype:Archetype, index:number}>}*/
    #entityToArchetype = new Map();

    /**
     * Maps signatures to Archetype
     *
     * @type {Map<BigInt, Archetype>}  */
    archetypes = new Map();

    /** @type {Map<BigInt, Query>} */
    queries = new Map();

    /** @type {Entity[]} */
    #deleteQueue = [];

    archetypeVersion = 0;

    /**
     *
     * @param {...Object} components
     * @returns {Entity}
     */
    createEntity(...components) {
        const entity = new Entity(this.#next++, this);
        const signature = this.createSignature(
            ...components.map((component) =>
                this.#getIdFromInstance(component),
            ),
        );
        const data = new Map();

        for (const component of components) {
            const index = this.#getIdFromInstance(component);
            data.set(index, component);
        }

        this.#addEntity(entity, data, signature);

        return entity;
    }

    /**
     * @param {Entity} entity
     */
    removeEntity(entity) {
        const record = this.#entityToArchetype.get(entity.id);
        if (!record) return;

        // Clean Components Before Removal
        const data = record.archetype.collectData(record.index);

        for (const component of data.values()) {
            this.#onComponentRemoved(entity, component);
        }

        // Removing from archetype
        const { archetype, index } = record;
        const { movedEntity, newIndex } = archetype.removeEntity(index);

        this.#entityToArchetype.delete(entity.id);

        if (movedEntity !== entity) {
            this.#entityToArchetype.set(movedEntity.id, {
                archetype,
                index: newIndex,
            });
        }
    }

    /**
     *
     * @param {Entity} entity
     */
    markForRemoval(entity) {
        entity.exists = false;
        this.#deleteQueue.push(entity);
    }

    clean() {
        for (const entity of this.#deleteQueue) {
            this.removeEntity(entity);
        }

        this.#deleteQueue = [];
    }

    /**
     *
     * @param {Entity} entity
     * @param {Map<Number, *>} data
     * @param {bigint} signature
     */
    #addEntity(entity, data, signature) {
        const archetype = this.#getArchetype(signature, data);
        const index = archetype.addEntity(entity, data);

        const details = {
            archetype,
            index,
        };

        this.#entityToArchetype.set(entity.id, details);

        for (const [i, comp] of data) {
            this.#onComponentAdded(entity, comp);
        }

        return details;
    }

    /**
     * @template T
     * @param {Entity} entity
     * @param {T} value
     * @param {Number?} key
     */
    addComponent(entity, value, key) {
        // Derive Key
        key = key ?? ComponentRegistry.getIndex(value.constructor);

        // Derive Archetype
        const lastArch = this.#entityToArchetype.get(entity.id);

        // transfer Archetype
        if (!this.#containsComponent(lastArch.archetype.signature, key)) {
            const newSignature =
                lastArch.archetype.signature | (1n << BigInt(key));
            const data = lastArch.archetype.collectData(lastArch.index);
            data.set(key, value);
            this.#onComponentAdded(entity, value);

            this.removeEntity(entity);
            this.#addEntity(entity, data, newSignature);
        } else {
            lastArch.archetype.components.get(key)[lastArch.index] = value;
            this.#onComponentAdded(entity, value);
        }
    }

    /**
     * @template T
     * @param {Entity} entity
     * @param {new (...args: any[]) => T} componentClass
     */
    removeComponent(entity, componentClass) {
        const compId = this.#getIdFromClass(componentClass);
        const lastArchData = this.#entityToArchetype.get(entity.id);

        if (!this.#containsComponent(lastArchData.archetype.signature, compId))
            return;

        //Calling remove event
        const component =
            lastArchData.archetype.components.get(compId)[lastArchData.index];
        this.#onComponentRemoved(entity, component);

        const newSignature =
            lastArchData.archetype.signature & ~(1n << BigInt(compId));

        // Delete data
        const data = lastArchData.archetype.collectData(lastArchData.index);
        data.delete(compId);

        this.removeEntity(entity);
        this.#addEntity(entity, data, newSignature);
    }

    #createArchetype(signature, data) {
        this.archetypeVersion += 1;
        const archetype = new Archetype(signature);
        for (const index of data.keys()) {
            archetype.components.set(index, []);
        }
        this.archetypes.set(signature, archetype);

        return archetype;
    }

    #getArchetype(signature, data) {
        let archetype = this.archetypes.get(signature);
        if (!archetype) {
            return this.#createArchetype(signature, data);
        }
        return archetype;
    }

    /**
     * @template T
     * @param  {...new (...args: any[]) => T} componentClasses
     * @returns {Query}
     */
    queryByComponents(...componentClasses) {
        return this.queryByIds(
            ...componentClasses.map((cClass) =>
                ComponentRegistry.getIndex(cClass),
            ),
        );
    }

    /**
     *
     * @param  {...Number} ids
     * @returns {Query}
     */
    queryByIds(...ids) {
        const signature = this.createSignature(...ids);
        if (this.queries.has(signature)) return this.queries.get(signature);

        const query = new Query(this, signature);
        this.queries.set(signature, query);

        return query;
    }

    /**
     *
     * @param  {...Number} ids
     * @returns {BigInt}
     */
    createSignature(...ids) {
        return ids.reduce((acc, v) => acc | (1n << BigInt(v)), 0n);
    }

    #containsComponent(signature, id) {
        const compSig = 1n << BigInt(id);
        return (signature & compSig) === compSig;
    }

    /**
     * @template T
     * @param {Entity} entity
     * @param {new (...args: any[]) => T} componentClass
     */
    hasComponent(entity, componentClass) {
        const id = this.#getIdFromClass(componentClass);
        const signature = this.#entityToArchetype.get(entity.id).archetype
            .signature;

        return this.#containsComponent(signature, id);
    }

    /**
     * @template T
     * @param {Entity} entity
     * @param {new (...args: any[]) => T} componentClass
     *
     * @returns {T}
     */
    getComponent(entity, componentClass) {
        const id = this.#getIdFromClass(componentClass);
        const archetypeData = this.#entityToArchetype.get(entity.id);

        return archetypeData.archetype.components.get(id)[archetypeData.index];
    }

    /**
     *
     * @param {Entity} entity
     */
    getEntityData(entity) {
        const archetypeData = this.#entityToArchetype.get(entity.id);

        return archetypeData.archetype.collectData(archetypeData.index);
    }

    /**
     * @template T
     * @param {T} componentInstance
     * @returns
     */
    #getIdFromInstance(componentInstance) {
        return this.#getIdFromClass(componentInstance.constructor);
    }

    /**
     * @template T
     * @param {new (...args: any[]) => T} componentClass
     */
    #getIdFromClass(componentClass) {
        return ComponentRegistry.getIndex(componentClass);
    }

    #onComponentAdded(entity, componentInstance) {
        const compId = this.#getIdFromInstance(componentInstance);

        this.#listeners.add
            .filter((s) => this.#getIdFromClass(s.component) === compId)
            .forEach((s) => s.callback(entity, componentInstance));
    }
    #onComponentRemoved(entity, componentInstance) {
        const compId = this.#getIdFromInstance(componentInstance);

        this.#listeners.remove
            .filter((s) => this.#getIdFromClass(s.component) === compId)
            .forEach((s) => s.callback(entity, componentInstance));
    }

    #listeners = {
        /**@type {Array<Subscriber>} */
        add: [],
        /**@type {Array<Subscriber>} */
        remove: [],
    };

    /**
     * @template T
     * @param {new (...args: any[]) => T} componentClass
     * @param {function(Entity, T):void} callback
     */
    subscribeComponentAdded(componentClass, callback) {
        this.#listeners.add.push(new Subscriber(componentClass, callback));
    }

    /**
     * @template T
     * @param {new (...args: any[]) => T} componentClass
     * @param {function(Entity, T):void} callback
     */
    subscribeComponentRemoved(componentClass, callback) {
        this.#listeners.remove.push(new Subscriber(componentClass, callback));
    }
}

class Subscriber {
    /**
     * @template T
     * @typedef {Object} Subscriber
     * @property {new (...args:any[]) => T} component
     * @property {(entity: Entity, component: T) => void} callback
     */
    constructor(component, callback) {
        this.component = component;
        this.callback = callback;
    }
}

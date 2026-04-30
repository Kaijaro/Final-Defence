import EntityManager from "./EntityManager";

/**
 * An API that interacts with the the entity manager
 * from the perspective of an entity
 */
export default class Entity {
    exists = true;

    /**
     * @param {Number} id
     * @param {EntityManager} world
     */
    constructor(id, world) {
        this.id = id;
        this.world = world;
    }

    delete() {
        this.world.markForRemoval(this);
    }

    /**
     * Will throw an error if the entity does not have the component
     *
     * @template T
     * @param {new (...args: any[]) => T} componentClass
     * @returns {T}
     */
    get(componentClass) {
        return this.world.getComponent(this, componentClass);
    }

    /**
     *
     * @returns The componentId -> component map for all components on the entity
     */
    getData() {
        return this.world.getEntityData(this);
    }

    /**
     * @template T
     * @param {new (...args: any[]) => T} componentClass
     * @returns {boolean} Whether the entity has the component or not
     */
    has(componentClass) {
        return this.world.hasComponent(this, componentClass);
    }

    /**
     * Adds a component to the entity
     *
     * This will trigger the entity to change archetype and is not safe to do
     * mid-query
     *
     * Adding a component that already exists will replace the previous component
     *
     * @template T
     * @param {T} component
     */
    add(component) {
        this.world.addComponent(this, component);
    }

    /**
     * @param {new (...args: any[]) => T} componentClass
     */
    removeComponent(componentClass) {
        this.world.removeComponent(this, componentClass);
    }
}

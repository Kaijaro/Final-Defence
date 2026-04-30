/**
 * Singleton class that assigns a unique run-time id to component classes
 */
class ComponentRegistry {
    #components = new Map();
    #next = 0;

    #register(componentClass) {
        const index = this.#next++;
        this.#components.set(componentClass, index);
        return index;
    }

    #has(componentClass) {
        return this.#components.has(componentClass);
    }

    /**
     * @template T
     * @param {new (...args: any[]) => T} componentClass
     * @returns {number}
     */
    getIndex(componentClass) {
        if (!this.#has(componentClass)) return this.#register(componentClass);

        return this.#components.get(componentClass);
    }
}

export default new ComponentRegistry();

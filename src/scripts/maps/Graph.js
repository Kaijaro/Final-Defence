/**
 * Generic graph data structure
 */

/**
 * @template V
 */
export class Vertex {
    /**
     * @param {number|string} id
     * @param {V} [data]
     */
    constructor(id, data = null) {
        /** @type {number|string} */
        this.id = id;

        /** @type {V|null} */
        this.data = data;

        /** @type {boolean} */
        this.walkable = true;
    }
}

/**
 * @template E
 */
export class Edge {
    /**
     * @param {number|string} from
     * @param {number|string} to
     * @param {object} [options]
     * @param {number} [options.weight]
     * @param {boolean} [options.walkable]
     * @param {boolean} [options.directed]
     * @param {E} [options.data]
     */
    constructor(
        from,
        to,
        { weight = 1, walkable = true, directed = false, data = null } = {},
    ) {
        /** @type {number|string} */
        this.from = from;

        /** @type {number|string} */
        this.to = to;

        /** @type {number} */
        this.weight = weight;

        /** @type {boolean} */
        this.walkable = walkable;

        /** @type {boolean} */
        this.directed = directed;

        /** @type {E|null} */
        this.data = data;
    }
}

/**
 * @template V, E
 */
export default class Graph {
    constructor() {
        /** @type {Map<number|string, Vertex<V>>} */
        this.vertices = new Map();

        /** @type {Set<Edge<E>>} */
        this.edges = new Set();

        /**
         * Adjacency map:
         * vertexId -> Set<Edge>
         * @type {Map<number|string, Set<Edge<E>>>}
         */
        this.adjacency = new Map();
    }

    /**
     * @param {number|string} id
     * @param {V} [data]
     * @returns {Vertex<V>}
     */
    addVertex(id, data = null) {
        if (this.vertices.has(id)) {
            throw new Error(`Vertex ${id} already exists`);
        }

        const vertex = new Vertex(id, data);
        this.vertices.set(id, vertex);
        this.adjacency.set(id, new Set());

        return vertex;
    }

    /**
     * @param {number|string} id
     * @returns {boolean}
     */
    hasVertex(id) {
        return this.vertices.has(id);
    }

    /**
     * @param {number|string} id
     * @returns {Vertex<V>|undefined}
     */
    getVertex(id) {
        return this.vertices.get(id);
    }

    /**
     * @param {number|string} from
     * @param {number|string} to
     * @param {object} [options]
     * @param {number} [options.weight]
     * @param {boolean} [options.walkable]
     * @param {boolean} [options.directed]
     * @param {E} [options.data]
     * @returns {Edge<E>}
     */
    addEdge(from, to, options = {}) {
        if (!this.vertices.has(from) || !this.vertices.has(to)) {
            throw new Error(`Invalid edge: ${from} -> ${to}`);
        }

        const edge = new Edge(from, to, options);
        this.edges.add(edge);

        this.adjacency.get(from).add(edge);

        // If undirected, mirror it
        if (!edge.directed) {
            this.adjacency.get(to).add(edge);
        }

        return edge;
    }

    /**
     * @param {number|string} id
     * @returns {Edge<E>[]}
     */
    getEdgesFrom(id) {
        return Array.from(this.adjacency.get(id) || []);
    }

    /**
     * @param {number|string} id
     * @returns {Vertex<V>[]}
     */
    getNeighbors(id) {
        const edges = this.getEdgesFrom(id);
        const neighbors = [];

        for (const edge of edges) {
            if (!edge.walkable) continue;

            if (edge.from === id) {
                neighbors.push(this.vertices.get(edge.to));
            } else if (!edge.directed && edge.to === id) {
                neighbors.push(this.vertices.get(edge.from));
            }
        }

        return neighbors;
    }

    /**
     * Useful for pathfinding (cost-aware neighbor lookup)
     * @param {number|string} id
     * @returns {{vertex: Vertex<V>, edge: Edge<E>}[]}
     */
    getTraversableEdges(id) {
        const edges = this.getEdgesFrom(id);
        const result = [];

        for (const edge of edges) {
            if (!edge.walkable) continue;

            if (edge.from === id) {
                result.push({
                    vertex: this.vertices.get(edge.to),
                    edge,
                });
            } else if (!edge.directed && edge.to === id) {
                result.push({
                    vertex: this.vertices.get(edge.from),
                    edge,
                });
            }
        }

        return result;
    }

    /**
     * @param {number|string} id
     */
    removeVertex(id) {
        if (!this.vertices.has(id)) return;

        this.vertices.delete(id);
        this.adjacency.delete(id);

        // Remove connected edges
        for (const edge of this.edges) {
            if (edge.from === id || edge.to === id) {
                this.edges.delete(edge);
            }
        }

        // Clean adjacency
        for (const [vid, edges] of this.adjacency) {
            for (const edge of edges) {
                if (edge.from === id || edge.to === id) {
                    edges.delete(edge);
                }
            }
        }
    }

    /**
     * @param {Edge<E>} edge
     */
    removeEdge(edge) {
        this.edges.delete(edge);

        this.adjacency.get(edge.from)?.delete(edge);
        this.adjacency.get(edge.to)?.delete(edge);
    }

    /**
     * Clears the graph
     */
    clear() {
        this.vertices.clear();
        this.edges.clear();
        this.adjacency.clear();
    }
}

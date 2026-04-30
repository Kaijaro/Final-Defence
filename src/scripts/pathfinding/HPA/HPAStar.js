import * as THREE from "three";
import { Pathfinder } from "../Pathfinder.js";
import { Cluster } from "./Cluster.js";
import { AbstractNode } from "./AbstractNode.js";
import { GridCoords, Tile, TileLevel } from "../../maps/TileLevel.js";
import Path from "../Path.js";
import { MinHeap } from "../../../js/ai/pathfinding/util/MinHeap.js";

export class HPAStar extends Pathfinder {
    /** @type {Array<Cluster>} */
    clusters = [];

    /**
     *
     * @param {TileLevel} map
     * @param {(start:Tile, end:Tile, gridSize:number)=>number} heuristic
     * @param {number} clusterSize
     */
    constructor(map, heuristic, clusterSize = 5) {
        super();
        this.map = map;
        this.clusterSize = clusterSize;
        this.heuristic = heuristic;
    }

    preprocess() {
        this.buildClusters();
        this.buildTransitions();
    }

    // Get cluster from a tile
    getCluster(tile) {
        return this.clusters.find((cluster) => cluster.contains(tile));
    }

    /**
     * Build our clusters and add to our cluster list
     */
    buildClusters() {
        const bounds = this.map.bounds;

        for (let r = bounds.y.min; r < bounds.y.size; r += this.clusterSize) {
            //prettier-ignore
            for (let c = bounds.x.min; c < bounds.x.size; c += this.clusterSize) { 

                const rowStart = r;
                const rowEnd = Math.min(
                    r + this.clusterSize - 1,
                    bounds.y.max,
                );

                const colStart = c;
                const colEnd = Math.min(
                    c + this.clusterSize - 1,
                    bounds.x.max,
                );

                this.clusters.push(
                    new Cluster(rowStart, rowEnd, colStart, colEnd),
                );
            }
        }
    }

    // Build transitions
    buildTransitions() {
        for (const cluster of this.clusters) {
            // scan horizontal edge (bottom)
            this.scanBorder(cluster, true);
            // scan vertical edge (right)
            this.scanBorder(cluster, false);
        }
    }

    /**
     * Do the scanning on either horizontal or vertical
     *
     * @param {Cluster} cluster
     * @param {Boolean} horizontal
     */
    scanBorder(cluster, horizontal) {
        const border = horizontal ? cluster.rowEnd : cluster.colEnd;
        const rangeStart = horizontal ? cluster.colStart : cluster.rowStart;
        const rangeEnd = horizontal ? cluster.colEnd : cluster.rowEnd;
        const limit = horizontal ? this.map.rows : this.map.cols;

        // No clusters in that direction
        if (border + 1 >= limit) return;

        // Iterate from range start to end to find border nodes
        for (let pos = rangeStart; pos <= rangeEnd; pos++) {
            const tileA = horizontal
                ? this.map.getTileByCoords(new GridCoords(pos, border))
                : this.map.getTileByCoords(new GridCoords(pos, border));
            const tileB = horizontal
                ? this.map.getTileByCoords(new GridCoords(pos, border + 1))
                : this.map.getTileByCoords(new GridCoords(border + 1, pos));

            if (!tileA || !tileB) continue;

            if (tileA.isWalkable() && tileB.isWalkable()) {
                this.createInterEdges(tileA, tileB);
            }
        }
    }

    /**
     *
     * @param {Tile} tileA
     * @param {Tile} tileB
     */
    createInterEdges(tileA, tileB) {
        const nodeA = this.getOrCreateNode(tileA, this.getCluster(tileA));
        const nodeB = this.getOrCreateNode(tileB, this.getCluster(tileB));

        nodeA.addNeighbour(nodeB, tileB.cost);
        nodeB.addNeighbour(nodeA, tileA.cost);
    }

    /**
     *
     * Get node if it exists or create node if it does not
     *
     * @param {Tile} tile
     * @param {Cluster} cluster
     * @returns {AbstractNode}
     */
    getOrCreateNode(tile, cluster) {
        const existing = cluster.transitions.find((n) => n.tile === tile);
        if (existing) return existing;

        const node = new AbstractNode(tile, cluster);
        cluster.transitions.push(node);
        return node;
    }

    // Build intra edges between abstract nodes in a cluster
    buildIntraEdges() {
        for (const cluster of this.clusters) {
            const transitions = cluster.transitions;

            for (let i = 0; i < transitions.length; i++) {
                for (let j = i + 1; j < transitions.length; j++) {
                    const start = transitions[i];
                    const end = transitions[j];

                    const result = this.modifiedAStar(
                        start.tile,
                        end.tile,
                        cluster,
                    );

                    if (result.path.length > 0) {
                        start.addNeighbour(end, result.cost);
                        end.addNeighbour(start, result.cost);
                    }
                }
            }
        }
    }

    // Find path will return our path
    // using HPA* by adding start and end nodes
    // to our higher level graph

    /**
     *
     * @param {Tile} start
     * @param {Tile} end
     */
    findPath(start, end) {
        const startNode = new AbstractNode(start, this.getCluster(start));
        const endNode = new AbstractNode(end, this.getCluster(end));

        if (startNode.cluster === endNode.cluster) {
            // Here I did not put in the cluster
            // because they may not be connected
            // or the path may be better
            return this.modifiedAStar(start, end).path;
        }

        // Connect start and end nodes to transitions in their cluster
        for (const transition of startNode.cluster.transitions) {
            const result = this.modifiedAStar(
                start,
                transition.tile,
                startNode.cluster,
            );

            if (result.path.length === 0) continue;

            startNode.addNeighbour(transition, result.cost);
            transition.addNeighbour(startNode, result.cost);
        }

        for (const transition of endNode.cluster.transitions) {
            const result = this.modifiedAStar(
                transition.tile,
                end,
                endNode.cluster,
            );

            if (result.path.length === 0) continue;

            endNode.addNeighbour(transition, result.cost);
            transition.addNeighbour(endNode, result.cost);
        }

        // Run high level A* on our abstract graph
        const result = this.modifiedAStar(startNode, endNode);

        const path = [];

        /** @type {Path<AbstractNode>} */
        const abstractPath = result.path;

        for (let i = 0; i < abstractPath.nodes.length - 1; i++) {
            const from = abstractPath.nodes[i].data.tile;
            const to = abstractPath.nodes[i + 1].data.tile;

            /** @type {Path<Tile>} */
            const segment = this.modifiedAStar(from, to).path;

            // Remove duplicate start node
            if (i > 0) segment.nodes.shift();

            for (const tile of segment) {
                path.push(tile);
            }
        }

        return this.emptyPath.from(path);
    }

    /**
     * Modified A*
     * Changes:
     *  - Works on both tile maps (low level) and abstract/hierarchical graph (high levels)
     *  - Optional cluster (low level map only), to restrict searching
     *  - Returns both path and cost
     *
     * @param {Tile|AbstractNode} start
     * @param {Tile|AbstractNode} end
     * @param {Cluster} [cluster=null]
     * @returns {{path:Path, cost: number}}
     */
    modifiedAStar(start, end, cluster = null) {
        const open = new MinHeap();

        /** @type {Map<Tile, number>} */
        const costs = new Map();

        /** @type {Map<Tile, Tile?>} */
        const parents = new Map();

        // Infer if hierarchical
        const highLevel = start instanceof AbstractNode;

        costs.set(start, 0);
        parents.set(start, null);
        open.enqueue(
            start,
            this.heuristic(start.tile ?? start, end.tile ?? end, 1),
        );
        const closed = new Set();

        while (!open.isEmpty()) {
            /** @type {Tile|AbstractNode} */
            const current = open.dequeue();

            if (closed.has(current)) continue;
            closed.add(current);

            // Found goal!
            if (current === end) {
                return {
                    path: this.tracePath(parents, start, end),
                    cost: costs.get(end),
                };
            }

            /** @type {{ neighbour:Tile|AbstractNode, cost:Number }[]} */
            const neighbours = highLevel
                ? current.neighbours
                : current.neighbors.map((n) => ({
                      neighbour: n,
                      cost: n.cost,
                  }));

            for (const { neighbour, cost } of neighbours) {
                // Skip nodes outside the cluster (low level)
                if (!highLevel && cluster && !cluster.contains(neighbour))
                    continue;

                const newCost = costs.get(current) + cost;

                if (!costs.has(neighbour) || newCost < costs.get(neighbour)) {
                    parents.set(neighbour, current);
                    costs.set(neighbour, newCost);

                    let h;
                    if (neighbour instanceof AbstractNode) {
                        h = this.heuristic(neighbour.tile, end.tile, 1);
                    } else {
                        h = this.heuristic(neighbour, end, 1);
                    }

                    open.enqueue(neighbour, newCost + h);
                }
            }
        }

        // No path found
        return { path: [], cost: Infinity };
    }
}

import { MinHeap } from "../../js/ai/pathfinding/util/MinHeap";
import { Tile, TileLevel } from "../maps/TileLevel";
import { Pathfinder } from "./Pathfinder";

export class AStar extends Pathfinder {
    /**
     *
     * @param {(start:Tile, end:Tile, gridSize:number)=>number} heuristic
     */
    constructor(heuristic) {
        super();
        this.heuristic = heuristic;
    }

    /**
     *
     * @param {Tile} start
     * @param {Tile} end
     * @param {TileLevel} map
     * @returns
     */
    findPath(start, end, map) {
        const open = new MinHeap();

        /** @type {Map<Tile, number>} */
        const costs = new Map();

        /** @type {Map<Tile, Tile?>} */
        const parents = new Map();

        costs.set(start, 0);
        parents.set(start, null);
        open.enqueue(start, this.heuristic(start, end, map.gridSize));
        const closed = new Set();

        while (!open.isEmpty()) {
            /** @type {Tile} */
            const current = open.dequeue();
            if (closed.has(current)) continue;
            closed.add(current);

            if (current === end) {
                return this.tracePath(parents, start, end);
            }

            for (let neighbour of current.neighbors) {
                if (!neighbour.isWalkable) continue;
                const newCost = costs.get(current) + neighbour.cost;

                if (!costs.has(neighbour) || newCost < costs.get(neighbour)) {
                    parents.set(neighbour, current);
                    costs.set(neighbour, newCost);

                    const priority =
                        newCost + this.heuristic(neighbour, end, map.gridSize);
                    open.enqueue(neighbour, priority);
                }
            }
        }
        return this.emptyPath;
    }

    /**
     *
     * @param {Tile} start
     * @param {Tile} end
     * @param {number} gridSize
     */
    static manhattan(start, end, gridSize) {
        const dx = Math.abs(start.gridCoords.x - end.gridCoords.x);
        const dy = Math.abs(start.gridCoords.y - end.gridCoords.y);

        return (dx + dy) * gridSize;
    }

    /**
     *
     * @param {Tile} start
     * @param {Tile} end
     * @param {number} gridSize
     */
    static diagonal(start, end, gridSize) {
        const dx = Math.abs(start.gridCoords.x - end.gridCoords.x);
        const dy = Math.abs(start.gridCoords.y - end.gridCoords.y);

        const minD = Math.min(dx, dy);
        const maxD = Math.max(dx, dy);

        return (minD * Math.SQRT2 + (maxD - minD)) * gridSize;
    }

    /**
     *
     * @param {Tile} start
     * @param {Tile} end
     * @param {number} gridSize
     */
    static euclidean(start, end, gridSize) {
        const dx = start.gridCoords.x - end.gridCoords.x;
        const dy = start.gridCoords.y - end.gridCoords.y;

        return Math.sqrt(dx * dx + dy * dy) * gridSize;
    }
}

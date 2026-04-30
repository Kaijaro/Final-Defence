import { Vector3 } from "three";
import { Tile } from "../../maps/Tile";
import { TileMap } from "../../maps/TileMap";
import { MinHeap } from "./util/MinHeap";

export class FlowField {
    /** @type {Map<Tile, number>} Maps tile to cost */
    heatMap = new Map();

    /** @type {Map<Tile, Vector3>} */
    flowMap = new Map();

    /**
     *
     * @param {TileMap} map
     * @param {Tile[]} goals
     */
    constructor(map, goals) {
        this.map = map;
        this.setGoals(goals);
    }

    /**
     *
     * @param {Tile[]} goals
     */
    setGoals(goals) {
        this.#createHeatMap(goals);
        this.#createFlowMap();
    }

    /**
     *
     * @param {Tile[]} goals
     */
    #createHeatMap(goals) {
        // Heat map will act as cost map
        this.heatMap.clear();

        // Nodes to be searched
        const open = new MinHeap();

        // Nodes already searched
        const closed = new Set();

        // Init Goals
        goals.forEach((goal) => {
            this.heatMap.set(goal, 0);
            open.enqueue(goal, 0);
        });

        while (!open.isEmpty()) {
            /** @type {Tile} */
            const current = open.dequeue();

            // Prevents processing already checked nodes
            if (closed.has(current)) continue;
            closed.add(current);

            for (const neighbor of this.#getNeighbors(current)) {
                const newCost = this.heatMap.get(current) + neighbor.cost;

                if (closed.has(neighbor)) continue;
                if (
                    !this.heatMap.has(neighbor) ||
                    newCost < this.heatMap.get(neighbor)
                ) {
                    this.heatMap.set(neighbor, newCost);
                    open.enqueue(neighbor, newCost);
                }
            }
        }
    }

    #createFlowMap() {
        this.flowMap.clear();

        for (const tile of this.heatMap.keys()) {
            this.flowMap.set(tile, this.#computeFlowDirection(tile));
        }
    }

    /**
     * Uses downhill direction
     *
     * Fallbacks to min cost direction if
     *  - downhill direction results in zero vector
     *  - downhill direction points into a wall
     *  - downhill direction points towards worse cost
     *
     * @param {Tile} tile
     */
    #computeFlowDirection(tile) {
        const origin = this.map.localize(tile);
        const originCost = this.heatMap.get(tile);

        // Zero vector if goal
        if (originCost === 0) return new Vector3();

        // Filter out missing neighbors or ones that have worse cost
        const neighbors = this.#getNeighbors(tile).filter(
            (neighbor) =>
                this.heatMap.has(neighbor) &&
                this.heatMap.get(neighbor) < originCost,
        );

        if (neighbors.length === 0) {
            return this.#computeMinCostDirection(tile);
        }

        // Converts tiles into weighted directions
        const weightedDirections = neighbors.map((neighbor) => {
            const neighborCostGain = originCost - this.heatMap.get(neighbor);
            const neighborDirection = this.map.localize(neighbor).sub(origin);

            return neighborDirection.setLength(neighborCostGain);
        });

        // Adds directions
        const sumDirection = weightedDirections.reduce(
            (a, v) => a.add(v),
            new Vector3(),
        );

        // Fallback if summed directions is the zero vector, lengthSq is slightly more efficient
        if (sumDirection.lengthSq() === 0) {
            return this.#computeMinCostDirection(tile);
        }

        const direction = sumDirection.normalize();

        // Get tile in downhill direction
        const futureLocation = origin
            .clone()
            .add(direction.clone().setLength(this.map.tileSize));
        const futureTile = this.map.quantize(futureLocation);

        // Default to min cost if downhill tile is a wall or worse cost
        if (
            !this.heatMap.has(futureTile) ||
            this.heatMap.get(futureTile) > originCost
        ) {
            return this.#computeMinCostDirection(tile);
        }

        return direction;
    }

    /**
     *  Fallback direction calculation
     *
     * @param {Tile} tile
     */
    #computeMinCostDirection(tile) {
        const origin = this.map.localize(tile);

        // Gets neighbor with lowest cost
        const neighbor = this.#getNeighbors(tile).reduce((a, v) =>
            this.heatMap.get(a) > this.heatMap.get(v) ? v : a,
        );

        return this.map.localize(neighbor).sub(origin).normalize();
    }

    /**
     *
     * @param {Tile} current
     * @returns {Tile[]}
     */
    #getNeighbors(current) {
        return this.map.getNeighbours(current);
    }

    /**
     *
     * @param {Tile} tile
     */
    getFlowFromTile(tile) {
        if (!this.flowMap.has(tile)) return new Vector3();

        return this.flowMap.get(tile);
    }

    /**
     *
     * @param {Vector3} position
     */
    getFlowFromPosition(position) {
        const tile = this.map.quantize(position);
        if (!tile) return new Vector3();

        return this.getFlowFromTile(tile);
    }
}

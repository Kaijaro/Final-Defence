import { Tile } from "../../maps/TileLevel";
import { Cluster } from "./Cluster";

export class AbstractNode {
    /** @type {{neighbour: AbstractNode, cost:number}[]} */
    neighbours = [];

    /**
     *
     * @param {Tile} tile
     * @param {Cluster} cluster
     */
    constructor(tile, cluster) {
        this.tile = tile;
        this.cluster = cluster;
    }

    /**
     *
     * @param {AbstractNode} neighbour
     * @param {number} cost
     */
    addNeighbour(neighbour, cost) {
        this.neighbours.push({ neighbour, cost });
    }
}

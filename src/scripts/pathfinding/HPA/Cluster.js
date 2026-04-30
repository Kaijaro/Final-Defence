import { Tile } from "../../maps/TileLevel";
import { AbstractNode } from "./AbstractNode";

// Cluster class for HPAStar
export class Cluster {
    /** @type {AbstractNode[]} */
    transitions = [];

    /**
     *
     * @param {number} rowStart
     * @param {number} rowEnd
     * @param {number} colStart
     * @param {number} colEnd
     */
    constructor(rowStart, rowEnd, colStart, colEnd) {
        this.rowStart = rowStart;
        this.rowEnd = rowEnd;
        this.colStart = colStart;
        this.colEnd = colEnd;
    }

    /**
     *
     * @param {Tile} tile
     * @returns {Boolean} Whether our cluster contains a particular tile
     */
    contains(tile) {
        return (
            tile.row >= this.rowStart &&
            tile.row <= this.rowEnd &&
            tile.col >= this.colStart &&
            tile.col <= this.colEnd
        );
    }
}

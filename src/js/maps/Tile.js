// Tile class, which is our nodes
export class Tile {
    // Possible tile types
    static Type = Object.freeze({
        Grass: Symbol("Grass"),
        Sand: Symbol("Sand"),
        Water: Symbol("Water"),
    });

    // Map to hold costs associated with types
    static Cost = new Map([
        [Tile.Type.Grass, 1],
        [Tile.Type.Sand, 3],
        [Tile.Type.Water, 10],
    ]);

    // Tile constructor
    /**
     *
     * @param {number} row
     * @param {number} col
     * @param {Symbol} type
     * @param {Number} height
     */
    constructor(row, col, type = Tile.Type.Grass, height = 1) {
        this.row = row;
        this.col = col;
        this.type = type;
        this.height = height;
        this.cost = Tile.Cost.get(this.type);

        this.walls = {
            north: true,
            south: true,
            east: true,
            west: true,
        };
    }

    // Check to see if we can walk on this tile
    isWalkable() {
        return this.type !== Tile.Type.Water;
    }
}

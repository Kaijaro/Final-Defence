import { Tile } from "./Tile";
import { LevelMap } from "./LevelMap";
import * as THREE from "three";
import { MazeGenerator } from "../pcg/MazeGenerator";

// TileMap class will hold information about our Tile grid
export class TileMap extends LevelMap {
    // TileMap constructor
    constructor(
        tileSize = 1,

        ...levelMapConfig
    ) {
        super(levelMapConfig);

        this.tileSize = tileSize;
        this.cols = Math.floor(this.width / this.tileSize);
        this.rows = Math.floor(this.depth / this.tileSize);

        this.grid = [];
        this.generateGrid();

        // Hold walkable tiles to get random walkable tile
        this.walkableTiles = this.grid
            .flat()
            .filter((tile) => tile.isWalkable());

        MazeGenerator.braidedGenerate(this, 0.5);
    }

    // Generate the tile grid with perlin noise
    generateGrid() {
        for (let r = 0; r < this.rows; r++) {
            let row = [];

            for (let c = 0; c < this.cols; c++) {
                let type = Tile.Type.Grass;
                let height = 0;

                row.push(new Tile(r, c, type, height));
            }
            this.grid.push(row);
        }
    }

    // Get neighbours
    // Updated for walls (maze)
    getNeighbours(tile) {
        let neighbours = [];

        let r = tile.row;
        let c = tile.col;

        // North
        if (this.isWalkable(r - 1, c) && !tile.walls.north) {
            neighbours.push(this.grid[r - 1][c]);
        }

        // South
        if (this.isWalkable(r + 1, c) && !tile.walls.south) {
            neighbours.push(this.grid[r + 1][c]);
        }

        // East
        if (this.isWalkable(r, c + 1) && !tile.walls.east) {
            neighbours.push(this.grid[r][c + 1]);
        }

        // West
        if (this.isWalkable(r, c - 1) && !tile.walls.west) {
            neighbours.push(this.grid[r][c - 1]);
        }

        return neighbours;
    }

    // Get adjacent tiles
    getAdjacentTiles(tile) {
        let neighbours = [];

        // we can move in 4 possible directions
        let directions = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
        ];

        // Iterate over the directions
        for (let d of directions) {
            let r = tile.row + d[0];
            let c = tile.col + d[1];

            // If the neighbouring tile is walkable
            // and it exists, add it to our list of neighbours
            if (this.isInGrid(r, c) && this.grid[r][c].isWalkable()) {
                neighbours.push(this.grid[r][c]);
            }
        }
        return neighbours;
    }

    // Test if in the grid
    isInGrid(row, col) {
        return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
    }

    // Quantize
    // Converts from Vector3 position to a tile
    quantize(position) {
        let row = Math.floor((position.z - this.minZ) / this.tileSize);
        let col = Math.floor((position.x - this.minX) / this.tileSize);
        return this.grid[row][col];
    }

    // Localize
    // Converts from a tile to a Vector3 position
    localize(tile) {
        return new THREE.Vector3(
            tile.col * this.tileSize + this.minX + this.tileSize / 2,
            0,
            tile.row * this.tileSize + this.minZ + this.tileSize / 2,
        );
    }

    // Get random walkable tile
    getRandomWalkableTile() {
        let index = Math.floor(Math.random() * this.walkableTiles.length);
        return this.walkableTiles[index];
    }

    // Tests if node at row, col is walkable
    isWalkable(row, col) {
        if (!this.isInGrid(row, col)) return false;
        return this.grid[row][col].isWalkable();
    }
}

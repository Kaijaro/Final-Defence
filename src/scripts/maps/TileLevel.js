import { randInt } from "three/src/math/MathUtils.js";
import {
    BoundingBox2D,
    Mesh,
    MeshHighlight,
    Renderable,
    Transform,
} from "../../ecs/Components";
import Entity from "../../ecs/core/Entity";
import EntityManager from "../../ecs/core/EntityManager";
import EntityBuilder from "../entities/EntityBuilder";
import Graph from "./Graph";
import * as THREE from "three";
import { TileRendererComponent } from "./TileLevelRenderer";

/**
 * Grid space coordinates
 */
export class GridCoords {
    /**
     *
     * @param {number} x
     * @param {number} y
     */
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    toKey() {
        return `${this.x},${this.y}`;
    }

    static fromKey(key) {
        const [x, y] = key.split(",").map(Number);
        return new GridCoords(x, y);
    }

    add(dx, dy) {
        return new GridCoords(this.x + dx, this.y + dy);
    }
}

// Tag that says this objects blocks things
export class ObstructionComp {}

// Component for each tile
export class TileComp {
    static default = Symbol("default");

    constructor({ cost = 1, walkable = true, type = TileComp.default } = {}) {
        this.cost = cost;
        this.walkable = walkable;
        this.type = type;
    }
}

// Grid conversion calculations
export class GridMath {
    static #defaultOrigin = new THREE.Vector3();

    /**
     *
     * @param {GridCoords} coords local grid position
     * @param {number} gridSize
     * @param {THREE.Vector3} origin
     * @returns {THREE.Vector3} the space in world
     */
    static toWorld(coords, gridSize, origin = this.#defaultOrigin) {
        return new THREE.Vector3(
            origin.x + coords.x * gridSize,
            origin.y,
            origin.z + coords.y * gridSize,
        );
    }

    /**
     *
     * @param {THREE.Vector3} position world space position
     * @param {number} gridSize
     * @returns {GridCoords} the local grid position
     */
    static fromWorld(position, gridSize) {
        return new GridCoords(
            Math.round(position.x / gridSize),
            Math.round(position.z / gridSize),
        );
    }

    static nearWorld(position, gridSize) {
        const coords = new Map();

        let coord = new GridCoords(
            Math.floor(position.x / gridSize),
            Math.floor(position.z / gridSize),
        );

        coords.set(coord.toKey(), coord);

        coord = new GridCoords(
            Math.ceil(position.x / gridSize),
            Math.floor(position.z / gridSize),
        );

        coords.set(coord.toKey(), coord);

        coord = new GridCoords(
            Math.floor(position.x / gridSize),
            Math.ceil(position.z / gridSize),
        );

        coords.set(coord.toKey(), coord);

        coord = new GridCoords(
            Math.ceil(position.x / gridSize),
            Math.ceil(position.z / gridSize),
        );

        coords.set(coord.toKey(), coord);

        return Array.from(coords.values());
    }
}

// Base tile object
export class Tile {
    /** @type {Set<Entity>} */
    occupants = new Set();

    /**
     *
     * @param {THREE.Vector3} position
     * @param {Entity} entity
     * @param {GridCoords} gridCoords
     * @param {TileLevel} tileLevel
     *
     */
    constructor(position, entity, gridCoords, tileLevel) {
        this.position = position;
        this.entity = entity;
        this.gridCoords = gridCoords;
        this.level = tileLevel;

        if (!this.entity.has(TileComp)) {
            this.entity.add(new TileComp());
        }
    }

    get index() {
        return this.gridCoords.toKey();
    }

    /**
     *
     * @param {Entity} entity
     */
    addOccupant(entity) {
        this.occupants.add(entity);
    }

    get isWalkable() {
        return this.occupants.size === 0 || this.entity.get(TileComp).walkable;
    }

    get cost() {
        return this.entity.get(TileComp).cost;
    }

    get top() {
        return this.position
            .clone()
            .add(
                new THREE.Vector3(
                    0,
                    this.entity.get(TileRendererComponent).halfHeight,
                    0,
                ),
            );
    }

    get neighbors() {
        return this.level.getNeighbors(this.index);
    }
}

// Updated TileMap
export class TileLevel {
    /** @type {Graph<Tile, any>} */
    graph = new Graph();

    /**
     *
     * @param {EntityManager} world
     */
    constructor(world, gridSize = 1, gridHeight) {
        this.world = world;
        this.gridSize = gridSize;
        this.gridHeight = gridHeight ?? -gridSize / 2;
    }

    /**
     *
     * @param {number} rowStart
     * @param {number} rowEnd
     * @param {number} colStart
     * @param {number} colEnd
     * @param {(coords: GridCoords, position: THREE.Vector3) => EntityBuilder} builder
     */
    generateGrid(
        rowStart,
        rowEnd,
        colStart,
        colEnd,
        builder = this.defaultBuilder,
    ) {
        const added = [];

        for (let row = rowStart; row < rowEnd; row++) {
            for (let col = colStart; col < colEnd; col++) {
                const coords = new GridCoords(col, row);

                const position = GridMath.toWorld(
                    coords,
                    this.gridSize,
                    new THREE.Vector3(0, this.gridHeight, 0),
                );
                const entity = builder.call(this, coords, position).build();
                const tile = new Tile(position, entity, coords, this);
                this.graph.addVertex(tile.index, tile);
                added.push(tile);
            }
        }

        const directions = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ];

        for (const tile of added) {
            for (const [offsetX, offsetZ] of directions) {
                const a = tile.gridCoords;
                const b = tile.gridCoords.add(offsetX, offsetZ);
                const adjKey = b.toKey();

                if (!this.graph.hasVertex(adjKey)) continue;

                if (a.x < b.x || (a.x === b.x && a.y < b.y)) {
                    this.graph.addEdge(tile.index, adjKey, {
                        weight: 1,
                        walkable: true,
                    });
                }
            }
        }
    }

    #bounds = {
        x: {
            min: 0,
            max: 0,
            size: 0,
        },
        y: {
            min: 0,
            max: 0,
            size: 0,
        },
        version: -1,
    };

    #version = 0;

    get bounds() {
        if (this.#bounds.version === this.#version) {
            return this.#bounds;
        }

        this.#bounds.version = this.#version;

        for (const vert of this.graph.vertices.values()) {
            const { x, y } = vert.data.gridCoords;

            this.#bounds.x.min = Math.min(this.#bounds.x.min, x);
            this.#bounds.x.max = Math.max(this.#bounds.x.max, x);
            this.#bounds.y.min = Math.min(this.#bounds.x.min, y);
            this.#bounds.y.max = Math.max(this.#bounds.x.max, y);
        }

        if (this.graph.vertices.size > 0) {
            this.#bounds.x.size = this.#bounds.x.max - this.#bounds.x.min + 1;
            this.#bounds.y.size = this.#bounds.x.max - this.#bounds.x.min + 1;
        } else {
            this.#bounds.x = {
                min: 0,
                max: 0,
                size: 0,
            };
            this.#bounds.y = {
                min: 0,
                max: 0,
                size: 0,
            };
        }

        return this.#bounds;
    }

    getRandomTile(walkableOnly = false) {
        let tiles = Array.from(this.graph.vertices.values());

        if (walkableOnly) tiles = tiles.filter((tile) => tile.data.isWalkable);

        if (tiles.length === 0) return null;

        const randomIndex = randInt(0, tiles.length - 1);
        return tiles[randomIndex].data;
    }

    /**
     *
     * @param {string} index
     * @returns {Tile[]}
     */
    getNeighbors(index) {
        return this.graph
            .getNeighbors(index)
            .map((v) => v?.data)
            .filter(Boolean);
    }

    /**
     *
     * @param {THREE.Vector3} position
     */
    getTileByWorld(position) {
        return this.getTileByKey(this.quantize(position));
    }

    /**
     *
     * @param {GridCoords} coords
     */
    getTileByCoords(coords) {
        return this.getTileByKey(coords.toKey());
    }

    /**
     *
     * @param {string} key
     */
    getTileByKey(key) {
        return this.graph.getVertex(key)?.data;
    }

    /**
     *
     * @param {Entity} entity
     */
    getTileByEntity(entity) {
        return this.getTileByWorld(entity.get(Transform).position);
    }

    /**
     *
     * @param {THREE.Vector3} worldPosition
     */
    queryNear(worldPosition) {
        return GridMath.nearWorld(worldPosition, this.gridSize)
            .map((coords) => this.getTileByCoords(coords))
            .filter((tile) => Boolean(tile));
    }

    /**
     *
     * @param {THREE.Vector3} position
     */
    quantize(position) {
        return GridMath.fromWorld(position, this.gridSize).toKey();
    }

    /**
     * @param {GridCoords} coords
     */
    defaultBuilder(coords, position) {
        const isEven = (coords.x + coords.y) % 2 === 0;

        const builder = new EntityBuilder(this.world);
        builder.add(
            new TileRendererComponent(
                position,
                new THREE.Vector3(this.gridSize, 1, this.gridSize),
                {
                    color: isEven
                        ? new THREE.Color(1, 1, 1)
                        : new THREE.Color(0.5, 0.5, 0.5),
                },
            ),
        );

        builder.add(new Transform({ position }));
        builder.add(
            new Mesh({
                geometry: new THREE.BoxGeometry(
                    this.gridSize,
                    1,
                    this.gridSize,
                ),
                color: isEven
                    ? new THREE.Color(1, 1, 1)
                    : new THREE.Color(0.5, 0.5, 0.5),
            }),
        );
        builder.add(new MeshHighlight({ visible: false, opacity: 0.5 }));

        return builder;
    }

    /**
     *
     * @param {string} tileId
     */
    addSampleOccupant(tileId) {
        const tile = this.getTileByKey(tileId);
        if (!tile) return;
        if (!tile.isWalkable) return;

        const position = GridMath.toWorld(
            tile.gridCoords,
            this.gridSize,
            new THREE.Vector3(0, this.gridHeight + this.gridSize, 0),
        );

        const builder = new EntityBuilder(this.world);
        builder.add(new Renderable());
        builder.add(new Transform({ position }));
        builder.add(
            new Mesh({
                geometry: new THREE.BoxGeometry(
                    this.gridSize,
                    1,
                    this.gridSize,
                ),
                color: new THREE.Color(0, 0, 0),
            }),
        );

        builder.add(new ObstructionComp());
        builder.add(
            new BoundingBox2D({ sizeX: this.gridSize, sizeZ: this.gridSize }),
        );
        const wall = builder.build();

        tile.addOccupant(wall);

        return wall;
    }

    /**
     *
     * @param {string} tileId
     * @param {(tile: Tile, builder: EntityBuilder, position:THREE.Vector3) => EntityBuilder} builder
     */
    addOccupant(tileId, builder) {
        const tile = this.getTileByKey(tileId);
        const position = GridMath.toWorld(
            tile.gridCoords,
            this.gridSize,
            new THREE.Vector3(0, this.gridHeight + this.gridSize, 0),
        );

        if (!tile) return;
        if (!tile.isWalkable) return;

        const wall = builder(
            tile,
            new EntityBuilder(this.world),
            position,
        ).build();
        tile.addOccupant(wall);
        return wall;
    }
}

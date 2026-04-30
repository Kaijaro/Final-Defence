import { Tile, TileLevel } from "../maps/TileLevel";
import Path from "./Path";

export class Pathfinder {
    constructor() {
        if (new.target === Pathfinder) {
            throw new Error("Cannot initialize abstract class");
        }
    }

    /**
     *
     * @param {Tile} start
     * @param {Tile} end
     * @param {TileLevel} map
     */
    findPath(start, end, map) {
        throw new Error("Must implement findPath!");
    }

    /**
     *
     * @param {Tile} v
     */
    #pathDistanceFn = (v) => v.position;

    get emptyPath() {
        return new Path(this.#pathDistanceFn);
    }

    /**
     *
     * @param {Map<Tile, Tile>} parents
     * @param {Tile} start
     * @param {Tile} end
     */
    tracePath(parents, start, end) {
        const path = [end];
        let current = end;

        while (current !== start) {
            current = parents.get(current);
            path.unshift(current);
        }

        return this.emptyPath.from(path);
    }
}

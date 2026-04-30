import EntityManager from "../ecs/core/EntityManager";
import * as THREE from "three";
import { Transform } from "../ecs/Components";
import {
    EnemyUnit,
    PathFollowTarget,
    Spawner,
} from "../scripts/behaviors/UnitComponents";
import Entity from "../ecs/core/Entity";
import HighlightController from "../controllers/HighlightController";
import { TileLevel } from "../scripts/maps/TileLevel";
import { AStar } from "../scripts/pathfinding/Astar";
import { HPAStar } from "../scripts/pathfinding/HPA/HPAStar";
import { WaveSystem } from "../scripts/domain/Wave";
import { PseudoRandom } from "../js/pcg/PseudoRandom";

export default class SpawnerSystem {
    /**
     *
     * @param {EntityManager} world
     * @param {TileLevel} tileLevel
     * @param {WaveSystem} waveSystem
     */
    constructor(world, tileLevel, waveSystem) {
        this.world = world;
        this.tileLevel = tileLevel;
        this.waveSystem = waveSystem;

        this.highlighter = new HighlightController(this.world);

        this.pathfinder = new HPAStar(this.tileLevel, AStar.euclidean);

        this.spawnIndex = 0;
        this.spawnBase = 3;
    }

    /**
     * @template T
     * @param {Array<T>} array
     *
     * @returns {T}
     */
    randomSelection(array) {
        return array[
            PseudoRandom.halton(
                this.spawnBase,
                this.spawnIndex++,
                0,
                array.length,
            )
        ];
    }

    update(dt) {
        const spawnerQuery = this.world.queryByComponents(Spawner);

        this.waveSystem.update(dt);

        const activeWave = this.waveSystem.activeWave;
        if (!activeWave) return;

        const spawnQueue = activeWave.spawnQueue;
        const spawners = Array.from(spawnerQuery);
        if (spawners.length === 0) return;

        for (const spawn of Array.from(spawnQueue)) {
            const e = this.randomSelection(spawners);
            const spawner = e.get(Spawner);

            const targetQuery = this.world.queryByComponents(...spawner.target);
            const bases = Array.from(targetQuery);

            // No Base, not spawning
            if (bases.length === 0) return;

            const target = this.randomSelection(bases);
            let path;

            if (!spawner.paths.has(target)) {
                path = this.#createPath(e, spawner, target);

                if (!path) continue;
            } else {
                path = spawner.paths.get(target);
            }

            const offset = new THREE.Vector3(
                THREE.MathUtils.randInt(-2, 2),
                0,
                THREE.MathUtils.randInt(-2, 2),
            );

            const currentTile = this.tileLevel.getTileByWorld(
                e.get(Transform).position.clone().add(offset),
            );

            if (!currentTile) continue;

            const entity = spawn.build(
                this.world,
                currentTile,
                path,
                e.has(EnemyUnit),
            );
            entity.add(new PathFollowTarget(target, targetQuery));
        }

        activeWave.spawnQueue = [];
    }

    /**
     *
     * @param {Entity} e
     * @param {Spawner} spawner
     * @param {Entity} target
     */
    #createPath(e, spawner, target) {
        const currentTile = this.tileLevel.getTileByWorld(
            e.get(Transform).position,
        );
        const targetTile = this.tileLevel.getTileByWorld(
            target.get(Transform).position,
        );

        const path = this.pathfinder.findPath(
            currentTile,
            targetTile,
            this.tileLevel,
        );

        spawner.paths.set(target, path);

        return path;
    }
}

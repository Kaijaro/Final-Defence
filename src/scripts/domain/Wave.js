import { Enemy, SampleDynamicEnemy } from "../entities/Enemies";

/**
 * Defines a spawn pattern
 */
export class Spawn {
    /**
     *
     * @param {Enemy} enemy
     */
    constructor(enemy, { amount = 1, interval = 1, delayAfter = 0 } = {}) {
        this.enemy = enemy;
        this.amount = amount;
        this.interval = interval;
        this.delayAfter = delayAfter;
    }

    get length() {
        return this.interval * (this.amount - 1) + this.delayAfter;
    }
}

/**
 * Defines a wave of spawn patterns
 */
export class Wave {
    // grace period before wave starts
    grace = 0;
    /** @type {Spawn[]} */
    spawns = [];

    get length() {
        return this.grace + this.spawns.reduce((a, v) => a + v.length, 0);
    }

    add(enemy, amount = 1, interval = 1, delayAfter = 0) {
        this.spawns.push(new Spawn(enemy, { amount, interval, delayAfter }));
        return this;
    }

    wait(seconds) {
        if (this.spawns.length === 0) {
            this.grace = seconds;
        } else {
            this.spawns[this.spawns.length - 1].delayAfter += seconds;
        }

        return this;
    }

    setMinLength(minLength) {
        const length = this.length;
        if (length >= minLength) return this;

        return this.wait(minLength - length);
    }
}

/**
 * Represents the active wave state
 */
export class ActiveWave {
    /** @type {Enemy[]} */
    spawnQueue = [];

    time = 0;

    /**
     *
     * @param {Wave} wave
     * @param {int} repeat
     * @param {{enemies:number, health:number}} ramping
     */
    constructor(wave, repeat, ramping) {
        this.wave = wave;
        this.time = 0;
        this.spawnIndex = 0;
        this.finished = false;
        this.spawns = this.wave.spawns
            .map((spawn) => {
                const span = (spawn.amount - 1) * spawn.interval;

                const amount = Math.round(
                    spawn.amount * (1 + repeat * ramping.enemies),
                );
                const interval = amount - 1 <= 0 ? span : span / (amount - 1);

                return {
                    length: spawn.length,
                    start: this.wave.grace,
                    interval,
                    enemy: spawn.enemy,
                    amount,
                    spawned: 0,
                    end: this.wave.grace + spawn.length,
                };
            })
            .map((spawn, i, arr) => {
                if (i === 0) return spawn;
                const last = arr[i - 1];

                spawn.start = last.end;
                spawn.end = spawn.start + spawn.length;

                return spawn;
            });
    }

    get spawn() {
        if (this.spawnIndex >= this.spawns.length) {
            return null;
        }

        return this.spawns[this.spawnIndex];
    }

    update(dt) {
        if (this.finished) return;
        this.time += dt;

        const spawn = this.spawn;

        // Finished
        if (!spawn) {
            this.finished = true;
            return;
        }

        if (spawn.start > this.time) return;

        // Not all spawned yet
        while (
            spawn.spawned < spawn.amount &&
            this.time >= spawn.start + spawn.spawned * spawn.interval
        ) {
            spawn.spawned += 1;
            this.spawnQueue.push(spawn.enemy);
        }

        if (this.time >= spawn.end) {
            this.spawnIndex += 1;
        }
    }
}

/**
 * Represents the whole wave system
 */
export class WaveSystem {
    /** @type {Wave[]} */
    waves = [];
    currentWave = 0;
    resetIndex = 0;
    currentRepeat = 0;
    currentWaveIndex = 0;

    // How repeat waves should scale
    ramping = {
        enemies: 0.5,
        health: 0.25,
    };

    /** @type {ActiveWave?} */
    activeWave = null;

    add(wave) {
        this.waves.push(wave);
        return this;
    }

    // Repeat wave and indexing calculations
    init() {
        if (this.waves.length === 0) return;

        let index;
        if (this.currentWave < this.waves.length) {
            index = this.currentWave % this.waves.length;
            this.currentRepeat = 0;
        } else {
            const repeatWaves = this.waves.length - this.resetIndex;
            index =
                ((this.currentWave - this.resetIndex) % repeatWaves) +
                this.resetIndex;

            this.currentRepeat = Math.floor(
                Math.max(this.currentWave - this.resetIndex, 0) / repeatWaves,
            );
        }

        this.currentWaveIndex = index;
        this.activeWave = new ActiveWave(
            this.waves[index],
            this.currentRepeat,
            this.ramping,
        );
    }

    /**
     * update step for the wave system
     *
     * @param {number} dt
     */
    update(dt) {
        if (!this.activeWave) this.init();

        this.activeWave.update(dt);

        if (
            this.activeWave.finished &&
            this.activeWave.spawnQueue.length === 0
        ) {
            this.currentWave += 1;
            this.init();
        }
    }
}

/**
 * Builds the game wave system
 */
export class SampleWaveSystem extends WaveSystem {
    constructor() {
        super();

        this.add(
            // Introducing Enemies 0
            new Wave()
                .wait(5)
                .add(new SampleDynamicEnemy(), 3, 2)
                .setMinLength(40),
        )
            .add(
                // Applying Tension 1
                new Wave()
                    .add(new SampleDynamicEnemy(), 12, 2)
                    .setMinLength(40),
            )
            .add(
                // Small Bursts 2
                new Wave()
                    .add(new SampleDynamicEnemy(), 6, 0)
                    .wait(3)
                    .add(new SampleDynamicEnemy(), 6, 0)
                    .wait(3)
                    .add(new SampleDynamicEnemy(), 6, 0)
                    .setMinLength(20),
            )
            .add(
                // Applying Tension 3
                new Wave()
                    .add(new SampleDynamicEnemy(), 12, 1.5)
                    .setMinLength(30),
            )
            .add(
                // Spike 4
                new Wave()
                    .add(new SampleDynamicEnemy(), 50, 0.25)
                    .setMinLength(30),
            )
            .add(
                // Applying Tension 5
                new Wave().add(new SampleDynamicEnemy(), 20).setMinLength(30),
            );

        this.resetIndex = 2;

        this.init();
    }
}

/**
 * Builds the menu wave system
 */
export class MenuWaveSystem extends WaveSystem {
    constructor() {
        super();

        this.add(new Wave().add(new SampleDynamicEnemy(), 20, 0).wait(30));

        this.resetIndex = 0;

        this.init();
    }
}

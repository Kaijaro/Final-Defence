import { Perlin } from "../../js/pcg/Perlin";
import { GridCoords, TileComp, TileLevel } from "./TileLevel";
import * as THREE from "three";
import TileRenderer, { TileRendererComponent } from "./TileLevelRenderer";
import EntityBuilder from "../entities/EntityBuilder";

/**
 * Base definition
 *
 * Smoothing isn't used anymore
 */
class BaseStruct {
	static types = Object.freeze({
		enemy: Symbol("enemy"),
		friendly: Symbol("friendly"),
	});
	constructor({
		size = 3,
		height = 1,
		origin = new GridCoords(0, 0),
		smooth = 0.05,
		type = BaseStruct.types.enemy,
	} = {}) {
		this.size = size;
		this.height = height;
		this.origin = origin;
		this.smooth = smooth;
		this.type = type;
	}
}

export default class TerrainSetup {
	static types = Object.freeze({
		water: Symbol("Water"),
		oil: Symbol("Oil"),
		grass: Symbol("Grass"),
	});

	config = {
		grid: {
			width: 25,
			length: 50,
		},
		bases: [
			new BaseStruct({
				origin: new GridCoords(0, 35),
				type: BaseStruct.types.friendly,
			}),
			new BaseStruct({
				origin: new GridCoords(12, 30),
				type: BaseStruct.types.friendly,
			}),
			new BaseStruct({
				origin: new GridCoords(-12, 30),
				type: BaseStruct.types.friendly,
			}),
			new BaseStruct({
				origin: new GridCoords(10, -30),
				type: BaseStruct.types.enemy,
			}),
			new BaseStruct({
				origin: new GridCoords(0, -35),
				type: BaseStruct.types.enemy,
			}),
			new BaseStruct({
				origin: new GridCoords(-10, -30),
				type: BaseStruct.types.enemy,
			}),
		],
		enemyTowers: [
			new GridCoords(5, -25),
			new GridCoords(-5, -25),
			new GridCoords(-15, -35),
			new GridCoords(15, -35),
		],
		friendlyTowers: [],
		// Perlin noise config
		noise: {
			smoothness: 0.075,
			detail: 2,
			roughness: 0.5,
			growth: 2,
		},
	};

	/**
	 *
	 * @param {TileLevel} tileLevel
	 * @param {THREE.Scene} scene
	 */
	constructor(tileLevel, scene, { depth = 50, width = 25 } = {}) {
		this.tileLevel = tileLevel;
		this.depth = depth;
		this.width = width;
		this.scene = scene;
		this.perlin = new Perlin(Math.max(this.depth, this.width) * 2 + 1);
	}

	#squareDistance(c1, c2) {
		const dx = Math.abs(c1.x - c2.x);
		const dy = Math.abs(c1.y - c2.y);

		return Math.max(dx, dy);
	}

	/**
	 * @param {GridCoords} coords
	 * @param {THREE.Vector3} position
	 * @returns
	 */
	buildTile(coords, position) {
		const builder = this.tileLevel.defaultBuilder(coords, position);
		// Perlin noise coords
		const nx = coords.x + this.config.grid.width;
		const ny = coords.y + this.config.grid.length;

		let value = this.perlin.octaveNoise(
			nx,
			ny,
			this.config.noise.smoothness,
			this.config.noise.detail,
			this.config.noise.roughness,
			this.config.noise.growth,
		);

		// Determines terrain type by perlin noise value
		// Defines height and color using this value
		const comp = builder.get(TileRendererComponent);
		let color;
		let height = 1;
		let cost = 1;
		let type = TerrainSetup.types.grass;

		if (value < 0.43) {
			color = new THREE.Color("#2fa1ff");
			height = 0.5;
			cost = 10;
			type = TerrainSetup.types.water;
		} else if (value < 0.52) {
			color = new THREE.Color("#308516");
		} else if (value < 0.65) {
			color = new THREE.Color("#0c4700");
			height = 1.2;
			cost = 2;
		} else {
			color = new THREE.Color("#1d0f0f");
			height = 0.9;
			cost = 10;

			type = TerrainSetup.types.oil;
		}

		comp.color = color;
		comp.setHeight(height);

		builder.add(new TileComp({ cost, type }));

		return builder;
	}

	generate() {
		// This runs the builder for each tile
		this.tileLevel.generateGrid(
			1 - this.depth,
			this.depth,
			1 - this.width,
			this.width,
			(coords, pos) => this.buildTile(coords, pos),
		);

		// Adds bases to the scene
		this.config.bases.forEach((base) => {
			const origin = base.origin.toKey();
			const isEnemy = base.type === BaseStruct.types.enemy;

			this.tileLevel.addOccupant(origin, (tile, builder, position) => {
				return builder.buildBase(
					tile.level.gridSize,
					tile.top.clone().add(new THREE.Vector3(0, 0.5, 0)),
					isEnemy,
				);
			});
		});

		// Adds enemy towers
		this.config.enemyTowers.forEach((coords) => {
			const tile = this.tileLevel.getTileByCoords(coords);
			if (!tile) return;

			new EntityBuilder(this.tileLevel.world)
				.createTowerOn(tile, true)
				.build();
		});

		// Adds friendly towers (if any)
		this.config.friendlyTowers.forEach((coords) => {
			const tile = this.tileLevel.getTileByCoords(coords);
			if (!tile) return;

			new EntityBuilder(this.tileLevel.world)
				.createTowerOn(tile, false)
				.build();
		});

		// Applies the TIleRenderer
		this.tileRenderer = new TileRenderer(this.tileLevel, this.scene);
		this.tileRenderer.build();
	}

	/**
	 * Sky box
	 */
	createSky() {
		const geometry = new THREE.SphereGeometry(500, 64, 64);
		geometry.scale(-1, 1, 1);

		const material = new THREE.ShaderMaterial({
			uniforms: {
				SKY_UPPER: { value: new THREE.Vector4(0.7, 0.8, 1, 1) },
				SKY_LOWER: { value: new THREE.Vector4(1, 0, 0, 1) },
			},

			vertexShader: /* glsl */ `
                varying vec2 vUv;
    
                void main() {
                    vUv = uv;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);             
                }
            `,

			fragmentShader: /* glsl */ `
                precision mediump float;
    
                varying vec2 vUv;
                uniform vec4 SKY_LOWER;
                uniform vec4 SKY_UPPER;
    
                void main() {
                    gl_FragColor = mix(SKY_LOWER, SKY_UPPER, vUv.y);
                }
            `,
		});

		return new THREE.Mesh(geometry, material);
	}
}

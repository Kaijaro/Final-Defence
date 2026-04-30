import PlayerController from "../controllers/PlayerController";
import Level from "../scripts/domain/Level";
import { Transform, Mesh, Renderable, Dynamics } from "../ecs/Components";
import Scene from "../engine/Scene";
import * as setup from "../engine/setup";
import EntityBuilder from "../scripts/entities/EntityBuilder";
import AISystem from "../systems/AISystem";
import DynamicsSystem from "../systems/DynamicsSystem";
import LevelWrapper from "../systems/LevelWrapper";
import RenderSystem from "../systems/RenderSystem";
import * as THREE from "three";

export default class Main extends Scene {
    level = new Level();

    onStart() {
        super.onStart();

        this.builder = new EntityBuilder(this.world);

        this.systems.push(new AISystem(this.world));
        this.systems.push(new DynamicsSystem(this.world));
        this.systems.push(new LevelWrapper(this.world, this.level));
        this.systems.push(new RenderSystem(this.world, this.scene));

        setup.showHelpers(this.scene, this.camera, this.renderer, this.level);

        this.playerController = new PlayerController(
            this.createPlayer(),
            this.inputManager,
        );

        this.npc = this.world.createEntity(
            new Transform(),
            new Dynamics({ friction: 0.9, topSpeed: 20, maxForce: 50 }),
            new Mesh({
                geometry: new THREE.ConeGeometry(0.5, 1, 30),
                rotation: new THREE.Euler(Math.PI / 2, 0, 0),
            }),
            new Renderable(),
        );
    }

    createPlayer() {
        return this.world.createEntity(
            new Transform(),
            new Dynamics({ friction: 0.9 }),
            new Mesh({
                geometry: new THREE.ConeGeometry(0.5, 1, 30),
                rotation: new THREE.Euler(Math.PI / 2, 0, 0),
            }),
            new Renderable(),
        );
    }

    onRemove() {}

    update(dt) {
        super.update(dt);

        this.playerController.update(dt);
        // const seek = this.npc.get(Seek);
        // const target = this.playerController.player
        // 	.get(Transform)
        // 	.position.clone();
        // seek.target.set(target.x, target.y, target.z);
    }
}

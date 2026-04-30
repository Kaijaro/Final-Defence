import { randFloat, randInt } from "three/src/math/MathUtils.js";
import Scene from "../../engine/Scene";
import * as setup from "../../engine/setup";
import { DebugVisuals } from "../../js/debug/DebugVisuals";
import { CollisionAvoid, Wander } from "../../scripts/behaviors/AIComponents";
import EntityBuilder from "../../scripts/entities/EntityBuilder";
import EntityInterface from "../../scripts/entities/EntityInterface";
import AISystem from "../../systems/AISystem";
import DynamicsSystem from "../../systems/DynamicsSystem";
import LevelWrapper from "../../systems/LevelWrapper";
import RenderSystem from "../../systems/RenderSystem";
import * as THREE from "three";
import Level from "../../scripts/domain/Level";
import {
    DebugPrototypeSceneSwitcher,
    DebugRoot,
} from "../../controllers/DebugGuiController";

export default class AvoidanceScene extends Scene {
    level = new Level();

    onStart() {
        this.createLights();
        this.loadWorld();
        this.loadSystems();
    }

    createLights() {
        const light = new THREE.DirectionalLight(0xffffff, 1);
        light.position.set(5, 5, 5);
        this.scene.add(light);

        const ambient = new THREE.AmbientLight(0xffffff, 0.3);
        this.scene.add(ambient);
    }

    loadSystems() {
        this.debugger = new DebugVisuals(this.scene);
        this.guiRoot = this.addSystem(new DebugRoot(this));
        new DebugPrototypeSceneSwitcher(this.guiRoot);

        this.systems.push(new AISystem(this.world, this.debugger));
        this.systems.push(new DynamicsSystem(this.world));
        this.systems.push(new LevelWrapper(this.world, this.level));
        this.systems.push(new RenderSystem(this.world, this.scene));

        setup.showHelpers(this.scene, this.camera, this.renderer, this.level);
    }

    loadWorld() {
        this.npc = new EntityInterface(
            new EntityBuilder(this.world)
                .createDynamic({
                    color: "blue",
                    position: this.level.randomPosition(),
                })
                .add(new Wander())
                .add(new CollisionAvoid())
                .build(),
        );

        this.objects = [];

        for (let i = 0; i < 10; i++) {
            const rad = randFloat(2, 5);

            const object = new EntityBuilder(this.world)
                .createRound({
                    position: this.level.randomPosition(rad),
                    radius: rad,
                })
                .build();

            this.objects.push(object);
        }
    }

    update(dt) {}
}

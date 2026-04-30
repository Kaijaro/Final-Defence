import PlayerController from "../../controllers/PlayerController";
import Level from "../../scripts/domain/Level";
import { Transform, Mesh, Renderable, Dynamics } from "../../ecs/Components";
import Scene from "../../engine/Scene";
import * as setup from "../../engine/setup";
import { Wander } from "../../scripts/behaviors/AIComponents";
import EntityBuilder from "../../scripts/entities/EntityBuilder";
import EntityInterface from "../../scripts/entities/EntityInterface";
import AISystem from "../../systems/AISystem";
import DynamicsSystem from "../../systems/DynamicsSystem";
import LevelWrapper from "../../systems/LevelWrapper";
import RenderSystem from "../../systems/RenderSystem";
import * as THREE from "three";
import {
    DebugPrototypeSceneSwitcher,
    DebugRoot,
} from "../../controllers/DebugGuiController";

export default class WanderScene extends Scene {
    level = new Level();

    onStart() {
        super.onStart();

        this.guiRoot = this.addSystem(new DebugRoot(this));
        new DebugPrototypeSceneSwitcher(this.guiRoot);

        const light = new THREE.DirectionalLight(0xffffff, 1);
        light.position.set(5, 5, 5);
        this.scene.add(light);

        const ambient = new THREE.AmbientLight(0xffffff, 0.3);
        this.scene.add(ambient);

        this.systems.push(new AISystem(this.world));
        this.systems.push(new DynamicsSystem(this.world));
        this.systems.push(new LevelWrapper(this.world, this.level));
        this.systems.push(new RenderSystem(this.world, this.scene));

        setup.showHelpers(this.scene, this.camera, this.renderer, this.level);

        new EntityBuilder(this.world).createDynamic().add(new Wander()).build();
    }
}

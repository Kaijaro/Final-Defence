import MouseController from "../../controllers/MouseController";
import PlayerController from "../../controllers/PlayerController";
import Level from "../../scripts/domain/Level";

import { Transform, Mesh, Renderable, Dynamics } from "../../ecs/Components";
import EntityManager from "../../ecs/core/EntityManager";
import Scene from "../../engine/Scene";
import * as setup from "../../engine/setup";
import State from "../../js/ai/decisions/state-machines/State";
import StateMachine from "../../js/ai/decisions/state-machines/StateMachine";
import { DebugVisuals } from "../../js/debug/DebugVisuals";
import { Flee, Seek, Wander } from "../../scripts/behaviors/AIComponents";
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

class StateData {
    /**
     *
     * @param {MouseController} mouse
     * @param {DebugVisuals} sceneDebugger
     * @param {EntityManager} world
     */
    constructor(mouse, sceneDebugger, world) {
        this.mouse = mouse;
        this.debugger = sceneDebugger;
        this.world = world;
    }
}

/** @extends {State<StateData>} */
class AvoidState extends State {
    enter() {
        for (const entity of this.data.world.queryByComponents(Dynamics)) {
            entity.add(new Flee(this.data.mouse.hit));
        }
    }
    exit() {
        for (const entity of this.data.world.queryByComponents(Dynamics)) {
            entity.removeComponent(Flee);
        }

        this.data.debugger.hide("mouse-avoid");
    }
    update(dt) {
        if (this.data.mouse.lmb.onStart) {
            return this.stateMachine.switchState(FollowState);
        }

        if (this.data.mouse.didHit) {
            this.data.debugger.showSphere("mouse-avoid", this.data.mouse.hit);

            for (const entity of this.data.world.queryByComponents(Flee)) {
                const flee = entity.get(Flee);
                if (flee) flee.target = this.data.mouse.hit;
            }
        }
    }
}

/** @extends {State<StateData>} */
class FollowState extends State {
    enter() {
        for (const entity of this.data.world.queryByComponents(Dynamics)) {
            entity.add(new Seek(this.data.mouse.hit));
        }
    }
    exit() {
        for (const entity of this.data.world.queryByComponents(Dynamics)) {
            entity.removeComponent(Seek);
        }
        this.data.debugger.hide("mouse-follow");
    }

    update(dt) {
        if (this.data.mouse.rmb.onStart) {
            return this.stateMachine.switchState(AvoidState);
        }

        if (!this.data.mouse.didHit) return;

        this.data.debugger.showSphere("mouse-follow", this.data.mouse.hit);

        for (const entity of this.data.world.queryByComponents(Seek)) {
            const seek = entity.get(Seek);
            if (seek) seek.target = this.data.mouse.hit;
        }
    }
}

export default class AvoidFollowScene extends Scene {
    level = new Level();
    isAvoid = false;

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
        this.mouse = new MouseController(this.inputManager, this.camera);
        this.prioritySystems.push(this.mouse);
        this.debugger = new DebugVisuals(this.scene);

        this.guiRoot = this.addSystem(new DebugRoot(this));
        new DebugPrototypeSceneSwitcher(this.guiRoot);
        this.systems.push(
            new StateMachine(
                FollowState,
                new StateData(this.mouse, this.debugger, this.world),
            ),
        );

        this.systems.push(new AISystem(this.world));
        this.systems.push(new DynamicsSystem(this.world));
        this.systems.push(new LevelWrapper(this.world, this.level));
        this.systems.push(new RenderSystem(this.world, this.scene));

        setup.showHelpers(this.scene, this.camera, this.renderer, this.level);
    }

    loadWorld() {
        new EntityBuilder(this.world).createDynamic().build();
    }
}

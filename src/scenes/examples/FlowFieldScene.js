import Level from "../../scripts/domain/Level";
import Scene from "../../engine/Scene";
import { DebugVisuals } from "../../js/debug/DebugVisuals";
import { FollowFlowField } from "../../scripts/behaviors/AIComponents";
import EntityBuilder from "../../scripts/entities/EntityBuilder";
import DynamicsSystem from "../../systems/DynamicsSystem";
import LevelWrapper from "../../systems/LevelWrapper";
import RenderSystem from "../../systems/RenderSystem";
import * as THREE from "three";
import { TileMap } from "../../js/maps/TileMap";
import { TileMapRenderer } from "../../js/renderers/TileMapRenderer";
import { FlowField } from "../../js/ai/pathfinding/FlowField";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import FlowFollowSystem from "../../systems/FlowFollowSystem";
import {
    DebugPrototypeSceneSwitcher,
    DebugRoot,
} from "../../controllers/DebugGuiController";

export default class FlowFieldScene extends Scene {
    async onStart() {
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

    loadWorld() {
        this.map = new TileMap(2);

        this.tileMapRenderer = new TileMapRenderer(this.map);
        this.tileMapRenderer.render(this.scene);

        // Creates 5 random goals with the yellow color
        this.goals = new Array(5)
            .fill()
            .map(() => this.map.getRandomWalkableTile());

        this.goals.forEach((goal) => {
            this.tileMapRenderer.setTileColor(goal, new THREE.Color("#fff203"));
        });

        // Creates the flow field with the created goals
        this.flowField = new FlowField(this.map, this.goals);

        // Draws debug arrows on flow field
        const debug = new DebugVisuals(this.scene);

        this.guiRoot = this.addSystem(new DebugRoot(this));
        new DebugPrototypeSceneSwitcher(this.guiRoot);

        this.flowField.flowMap.forEach((direction, tile) => {
            debug.createArrow(tile, direction, this.map);
        });

        this.NPCs = new Array(10)
            .fill()
            .map(() => this.map.getRandomWalkableTile())
            .map((tile) =>
                new EntityBuilder(this.world)
                    .createDynamic({
                        position: this.map.localize(tile),
                        maxForce: 500,
                        topSpeed: 100,
                        friction: 0.9,
                    })
                    .add(new FollowFlowField())
                    .build(),
            );
    }

    loadSystems() {
        this.debugger = new DebugVisuals(this.scene);
        this.level = new Level({
            width: this.map.width,
            depth: this.map.depth,
        });

        this.systems.push(
            new FlowFollowSystem(this.world, this.flowField, this.map),
        );
        this.systems.push(new DynamicsSystem(this.world));
        this.systems.push(new LevelWrapper(this.world, this.level));
        this.systems.push(new RenderSystem(this.world, this.scene));

        //setup.showHelpers(this.scene, this.camera, this.renderer, this.map);
        const axesHelper = new THREE.AxesHelper(100);
        this.scene.add(axesHelper);

        new OrbitControls(this.camera, this.renderer.domElement);

        // const gridHelper = new THREE.GridHelper(this.map.width, this.map.depth);
        // this.scene.add(gridHelper);
    }

    update(dt) {}
}

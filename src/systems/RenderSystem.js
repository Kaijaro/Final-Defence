import EntityManager from "../ecs/core/EntityManager";
import * as THREE from "three";
import {
    Lifespan,
    Mesh,
    MeshHighlight,
    Renderable,
    Transform,
} from "../ecs/Components";
import { EntityLabel, EntityLabelView } from "../scripts/ui/world/EntityLabel";

export default class RenderSystem {
    /**
     *
     * @param {EntityManager} world
     * @param {THREE.Scene} threeScene
     */
    constructor(world, threeScene) {
        this.world = world;
        this.scene = threeScene;

        this.world.subscribeComponentRemoved(Mesh, (entity, meshComp) => {
            if (meshComp.mesh) {
                this.scene.remove(meshComp.mesh);

                if (meshComp.mesh instanceof THREE.Mesh) {
                    meshComp.mesh.geometry.dispose();
                    meshComp.mesh.material.dispose();
                }
            }
        });

        this.world.subscribeComponentAdded(Renderable, (entity, renderable) => {
            if (!entity.has(Mesh)) return;

            const meshData = entity.get(Mesh);

            renderable.object = meshData.mesh;
            renderable.object.setRotationFromEuler(meshData.rotation);
            this.scene.add(renderable.object);
        });

        this.world.subscribeComponentRemoved(
            MeshHighlight,
            (entity, highlightComp) => {
                if (highlightComp.mesh) {
                    this.scene.remove(highlightComp.mesh);
                    highlightComp.mesh.geometry.dispose();
                    highlightComp.mesh.material.dispose();
                }
            },
        );
    }

    update(dt) {
        for (const e of this.world.queryByComponents(
            Transform,
            Mesh,
            Renderable,
        )) {
            const renderable = e.get(Renderable);
            const meshData = e.get(Mesh);
            const transform = e.get(Transform);

            if (!renderable.object) {
                renderable.object = meshData.mesh;

                renderable.object.setRotationFromEuler(meshData.rotation);

                this.scene.add(renderable.object);
            }

            renderable.object.rotation.z = -transform.rotation.y;
            renderable.object.position.copy(transform.position);

            if (e.has(MeshHighlight)) {
                const highlight = e.get(MeshHighlight);

                if (!highlight.mesh) {
                    highlight.mesh = new THREE.Mesh(
                        renderable.object.geometry.clone(),
                        new THREE.MeshBasicMaterial({
                            color: highlight.color,
                            transparent: true,
                            opacity: highlight.opacity,
                            depthWrite: false,
                        }),
                    );

                    highlight.mesh.scale.set(1.01, 1.01, 1.01);

                    this.scene.add(highlight.mesh);
                }

                highlight.mesh.visible = highlight.visible;
                highlight.mesh.position.copy(renderable.object.position);
                highlight.mesh.rotation.copy(renderable.object.rotation);
            }

            if (meshData.needsUpdate) {
                const mesh = renderable.object;

                if (meshData.material) {
                    mesh.material = meshData.material;
                } else {
                    mesh.material.color.set(meshData.color);
                }

                mesh.setRotationFromEuler(meshData.rotation);

                meshData.needsUpdate = false;
            }
        }
    }
}

export class WorldSpaceTextSystem {
    /**
     *
     * @param {EntityManager} world
     * @param {THREE.Camera} camera
     * @param {THREE.Scene} scene
     */
    constructor(world, camera, scene) {
        this.world = world;
        this.camera = camera;
        this.scene = scene;

        this.cache = new Map();

        this.world.subscribeComponentAdded(EntityLabel, (e, label) => {
            if (this.cache.has(e.id)) return;
            const view = new EntityLabelView();
            this.cache.set(e.id, view);
            this.scene.add(view.object);
            label.ui = view;
            label.ui.setText(label.text);
            label.ui.setOpacity(label.opacity);
        });

        this.world.subscribeComponentRemoved(EntityLabel, (e, label) => {
            label.ui?.dispose();
            this.cache.delete(e.id);
        });

        for (const e of this.world.queryByComponents(EntityLabel)) {
            if (this.cache.has(e.id)) return;
            const label = e.get(EntityLabel);

            const view = new EntityLabelView();
            this.cache.set(e.id, view);
            this.scene.add(view.object);
            label.ui = view;
            label.ui.setText(label.text);
            label.ui.setOpacity(label.opacity);
        }
    }

    update(dt) {
        //const cameraPos = this.camera.position;
        const temp = new THREE.Vector3();

        for (const e of this.world.queryByComponents(EntityLabel, Transform)) {
            const label = e.get(EntityLabel);
            const t = e.get(Transform);

            const ui = label.ui;

            // ui.setHealth(health.current, health.max);

            temp.copy(t.position);

            ui.setPosition(temp);

            if (e.has(Lifespan)) {
                const life = e.get(Lifespan);
                ui.setOpacity((life.remainingTime / life.lifespan) ** 0.5);
            }

            // const distance = cameraPos.distanceTo(temp);
            // const scale = THREE.MathUtils.clamp(10 / distance, 0.3, 1.5);

            // // ui.setScale(scale);
        }
    }
}

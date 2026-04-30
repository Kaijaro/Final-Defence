import { Mesh } from "../../ecs/Components";
import { GridCoords, TileLevel } from "./TileLevel";
import * as THREE from "three";

/**
 * Renderer used for the TileLevel
 */
export class TileRendererComponent {
    /**
     *
     * @param {THREE.Vector3} position
     * @param {THREE.Vector3} size
     */
    constructor(
        position,
        size,
        {
            scale = new THREE.Vector3(1, 1, 1),
            color = new THREE.Color(1, 0, 1),
            materialSlot = 0,
        },
    ) {
        this.position = position;
        this.scale = scale;
        this.color = color;
        this.materialSlot = materialSlot;
        this.size = size;
    }

    get halfHeight() {
        return (this.size.y * this.scale.y) / 2;
    }

    setHeight(value) {
        const floor = this.position.y - this.halfHeight;
        this.position.setY(floor + value / 2);
        this.scale.setY(value / this.size.y);
    }
}

export default class TileRenderer {
    /** @type {THREE.InstancedMesh} */
    mesh = null;

    /**
     *
     * @param {TileLevel} tileLevel
     * @param {THREE.Scene} scene
     */
    constructor(tileLevel, scene) {
        this.tileLevel = tileLevel;
        this.scene = scene;
    }

    build() {
        const tiles = Array.from(this.tileLevel.graph.vertices.values());
        const count = tiles.length;

        const geometry = new THREE.BoxGeometry(1, 1, 1);
        const material = new THREE.MeshStandardMaterial();

        this.mesh = new THREE.InstancedMesh(geometry, material, count);

        const dummy = new THREE.Object3D();

        tiles.forEach((v, i) => {
            const tile = v.data;
            const comp = tile.entity.get(TileRendererComponent);

            dummy.position.copy(comp.position);
            dummy.scale.copy(comp.scale);
            dummy.updateMatrix();

            this.mesh.setMatrixAt(i, dummy.matrix);
            this.mesh.setColorAt(i, comp.color);

            tile._instanceId = i;
        });

        this.mesh.instanceMatrix.needsUpdate = true;
        if (this.mesh.instanceColor) {
            this.mesh.instanceColor.needsUpdate = true;
        }

        this.scene.add(this.mesh);
    }
}

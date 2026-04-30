import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import * as THREE from "three";

export class HealthBar {
    /** @type {HealthBarView?} */
    ui = null;
}

export class HealthBarView {
    constructor() {
        // Root container
        this.container = document.createElement("div");
        this.container.style.pointerEvents = "none";

        // Background
        this.bg = document.createElement("div");
        this.bg.style.width = "40px";
        this.bg.style.height = "6px";
        this.bg.style.background = "rgba(0,0,0,0.6)";
        this.bg.style.borderRadius = "3px";
        this.bg.style.overflow = "hidden";

        // Fill
        this.fill = document.createElement("div");
        this.fill.style.height = "100%";
        this.fill.style.width = "100%";
        this.fill.style.background = "#4caf50"; // green
        this.fill.style.transition = "width 0.1s linear";

        this.bg.appendChild(this.fill);
        this.container.appendChild(this.bg);

        this.group = new THREE.Group();

        this.object = new CSS2DObject(this.container);
        this._offset = new THREE.Vector3(0, 1.5, 0);
        this.object.position.add(this._offset);
        this.group.add(this.object);
    }

    setHealth(current, max) {
        const ratio = Math.max(0, current / max);
        this.fill.style.width = `${ratio * 100}%`;

        // Optional: color shift
        if (ratio > 0.6) this.fill.style.background = "#4caf50";
        else if (ratio > 0.3) this.fill.style.background = "#ff9800";
        else this.fill.style.background = "#f44336";
    }

    setPosition(position) {
        //console.log(position);
        //this.object.position.copy(position);
        this.object.position.copy(position).add(this._offset);
        // this.object.updateMatrixWorld(true);
    }

    setScale(scale) {
        this.container.style.transform = `scale(${scale})`;
    }

    dispose() {
        this.object.removeFromParent();
    }
}

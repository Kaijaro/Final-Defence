import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import * as THREE from "three";

export class EntityLabel {
    /** @type {EntityLabelView?} */
    ui = null;

    constructor(text, { opacity = 1 } = {}) {
        this.text = text;
        this.opacity = opacity;
    }

    setText(text) {
        if (this.ui) {
            this.ui.setText(text);
        }

        this.text = text;
    }
}

export class EntityLabelView {
    constructor() {
        // Root container
        this.container = document.createElement("div");
        this.container.style.pointerEvents = "none";

        // Background
        this.bg = document.createElement("div");
        //this.bg.style.width = "50px";
        //this.bg.style.height = "6px";
        this.bg.style.background = "rgba(0, 0, 0, 0)";
        this.bg.style.borderRadius = "3px";
        // this.bg.style.overflow = "hidden";

        this.bg.textContent = "Text";
        this.bg.style.color = "white";
        this.bg.style.fontSize = "16px";
        this.bg.style.textAlign = "center";
        this.bg.style.fontFamily = "sans-serif";
        this.bg.style.background = "rgba(0, 0, 0, 0.5)";
        this.bg.style.padding = "2px 4px";
        this.bg.style.borderRadius = "4px";
        this.bg.style.whiteSpace = "pre-line";

        // // Fill
        // this.fill = document.createElement("div");
        // this.fill.style.height = "100%";
        // this.fill.style.width = "100%";
        // this.fill.style.background = "#4caf50"; // green
        // this.fill.style.transition = "width 0.1s linear";
        //this.bg.appendChild(this.fill);

        this.container.appendChild(this.bg);

        this.group = new THREE.Group();

        this.object = new CSS2DObject(this.container);
        this._offset = new THREE.Vector3(0, 2, 0);
        this.object.position.add(this._offset);
    }

    setText(text) {
        this.bg.textContent = text;
    }

    setPosition(position) {
        this.object.position.copy(position).add(this._offset);
    }

    setScale(scale) {
        this.container.style.transform = `scale(${scale})`;
    }

    setOpacity(opacity) {
        this.bg.style.opacity = opacity;
    }

    setBackgroundColor(r = 255, g = 255, b = 255, a = 1) {
        this.bg.style.background = `rgba(${r}, ${g}, ${b}, ${a})`;
    }

    dispose() {
        this.object.removeFromParent();
    }
}

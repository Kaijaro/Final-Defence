import * as THREE from "three";

/**
 * Represents the position in the scene
 */
export class Transform {
    /**
     *
     * @param {{position:THREE.Vector3, rotation:THREE.Vector3, scale:THREE.Vector3}} param0
     */
    constructor({ position, rotation, scale } = {}) {
        this.position = position ?? new THREE.Vector3();
        this.rotation = rotation ?? new THREE.Vector3();
        this.scale = scale ?? new THREE.Vector3(1, 1, 1);
        this.lastPosition = this.position.clone();
    }
}

/**
 * Superseded by dynamics
 */
export class Velocity {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }
}

/**
 * Tells the Render System to render this object to the scene
 * automatically
 *
 * The object must also have a mesh component
 */
export class Renderable {
    /**@type {THREE.Mesh?} */
    object = null;
}

/**
 * The dynamics layer.
 *
 * Used by the Dynamics system and implemented the same way from the course
 */
export class Dynamics {
    velocity = new THREE.Vector3(0, 0, 0);
    acceleration = new THREE.Vector3(0, 0, 0);

    constructor({ topSpeed = 5, mass = 1, friction = 1, maxForce = 15 } = {}) {
        this.topSpeed = topSpeed;
        this.maxForce = maxForce;
        this.mass = mass;
        this.friction = friction;
    }
}

/**
 * Used by the Rendering System
 *
 * Renders a mesh to the THREE.Scene
 */
export class Mesh {
    // Forces Renderer to reload mesh data if the color has changed
    needsUpdate = false;

    constructor({
        scale = new THREE.Vector3(1, 1, 1),
        mesh,
        geometry,
        material,
        color = "red",
        rotation = new THREE.Euler(),
    } = {}) {
        this.scale = scale;

        /** @type {THREE.BufferGeometry} */
        this.geometry = geometry ?? new THREE.BoxGeometry();
        this.geometry.scale(this.scale.x, this.scale.y, this.scale.z);

        /** @type {THREE.Material} */
        this.material = material ?? new THREE.MeshStandardMaterial({ color });

        this.rotation = rotation;
        this.color = color;

        /** @type {THREE.Mesh?} */
        this.mesh = mesh ?? new THREE.Mesh(this.geometry, this.material);
    }

    setColor(color) {
        this.color = color;
        this.material = new THREE.MeshStandardMaterial({ color });
        this.needsUpdate = true;
    }
}

/**
 * Used to be used to define highlights on objects
 *
 * Highlight Controller now uses a different method
 */
export class MeshHighlight {
    /** @type {THREE.Mesh?} */
    mesh = null;

    constructor({ color = "white", opacity = 0.3, visible = true } = {}) {
        this.color = color;
        this.opacity = opacity;
        this.visible = visible;
    }
}

/**
 * superseded by BoundingBox2D
 */
export class Collider {
    /** @type {Array<ColliderShape>} */
    shapes = [];

    constructor(...shapes) {
        this.shapes.push(...shapes);
    }
}

/**
 * Used by the Collision Detection System
 *
 * Sets the bounding box of an entity
 */
export class BoundingBox2D {
    constructor({ sizeX = 1, sizeZ = 1, offset = new THREE.Vector2() } = {}) {
        this.size = new THREE.Vector2(sizeX, sizeZ);
        this.offset = offset;
        this.halfSize = new THREE.Vector2(sizeX / 2, sizeZ / 2);
    }
}

/**
 * Added to objects to cause them to expire
 * Some systems will use this value to apply fade effects
 *
 * Driven by Lifespan System
 */
export class Lifespan {
    constructor(timeInSeconds) {
        this.lifespan = timeInSeconds;
        this.remainingTime = timeInSeconds;
    }
}

// Used to identify the label where the mouse is pointing
export class CursorTag {}

// Used to identify labels from commands
export class CommandTag {}

import { Color, Vector3 } from "three";

export const GizmosTypes = {
    point: "POINT",
    segment: "SEGMENT",
};

class GizmoParameters {
    constructor({
        color = new Color(1, 1, 1),
        alpha = 1,
        width = 1,
        persist = false,
    } = {}) {
        this.color = color;
        this.alpha = alpha;
        this.width = width;
        this.persist = persist;
    }
}

class Gizmo {
    constructor(type, parameters = {}) {
        this.type = type;
        this.parameters = new GizmoParameters(parameters);
    }
}

class Point extends Gizmo {
    constructor(origin = new Vector3(0, 0, 0), parameters = {}) {
        super(GizmosTypes.point, parameters);
        this.origin = origin;
    }
}

class Segment extends Gizmo {
    get length() {
        return this.a.distanceTo(this.b);
    }

    set length(length) {
        const dir = this.b.clone().sub(this.a).normalize();
        this.b = this.a.clone().add(dir.multiplyScalar(length));
    }

    constructor(
        a = new Vector3(0, 0, 0),
        b = new Vector3(0, 0, 0),
        parameters = {},
    ) {
        super(GizmosTypes.segment, parameters);
        this.a = a;
        this.b = b;
    }
}

export default class Gizmos {
    /**@type {Gizmo[]} */
    gizmos = [];

    defaults = new GizmoParameters();

    consume(callback) {
        let persist = [];
        for (const gizmo of this.gizmos) {
            if (gizmo.parameters.persist) {
                persist.push(gizmo);
            }
            callback(gizmo);
        }

        this.gizmos = persist;
    }

    #mergeParameters(overrides) {
        return new GizmoParameters({
            ...this.defaults,
            ...overrides,
        });
    }

    /**
     *
     * @param {Vector3} origin
     * @param {GizmoParameters} parameters
     */
    point(origin, parameters) {
        this.gizmos.push(new Point(origin, this.#mergeParameters(parameters)));
    }

    /**
     *
     * @param {Vector3} start
     * @param {Vector3} end
     * @param {GizmoParameters} parameters
     */
    segment(start, end, parameters) {
        this.gizmos.push(
            new Segment(start, end, this.#mergeParameters(parameters)),
        );
    }

    /**
     *
     * @param {Vector3} origin
     * @param {Vector3} vector
     * @param {GizmoParameters} parameters
     */
    vector(origin, vector, parameters) {
        this.gizmos.push(
            new Segment(
                origin,
                origin.clone().add(vector),
                this.#mergeParameters(parameters),
            ),
        );
    }

    /**
     *
     * @param {Vector3} origin
     * @param {Vector3} direction
     * @param {Number} length
     * @param {GizmoParameters} parameters
     */
    ray(origin, direction, length, parameters) {
        this.gizmos.push(
            new Segment(
                origin,
                origin.clone().add(direction.clone().setLength(length)),
                this.#mergeParameters(parameters),
            ),
        );
    }
}

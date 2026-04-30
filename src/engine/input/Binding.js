/**
 * Represents a binding definition
 */

export const TYPES = {
    boolean: "BOOLEAN",
    scalar: "SCALAR",
    axis: "AXIS",
    vector2: "VECTOR2",
};

export const DEVICES = {
    mouse: "MOUSE",
    key: "KEY",
};

export const MOUSE = {
    left: 0,
    middle: 1,
    right: 2,
};

export class Binding {
    /**
     *
     * @param {{source: String, device: String, type:String, scale:Number?}} param0
     */
    constructor({ source, device, type, scale = 1 } = {}) {
        this.source = source;
        this.device = device;
        this.type = type;
        this.scale = scale;
    }
}

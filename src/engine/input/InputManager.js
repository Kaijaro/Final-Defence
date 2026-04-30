import Action from "./Action";
import ActionMap from "./ActionMap";
import { Binding, DEVICES, TYPES } from "./Binding";
import InputState from "./InputState";

/**
 * Creates binding from input state to action state
 */
export default class InputManager {
    inputState = new InputState();
    actionMap = new ActionMap();

    constructor() {
        window.addEventListener("keydown", (e) => {
            this.inputState.onKeyDown(e.key.toLowerCase());
        });

        window.addEventListener("keyup", (e) => {
            this.inputState.onKeyUp(e.key.toLowerCase());
        });

        window.addEventListener("mousemove", (e) => {
            this.inputState.onMouseMove(e.clientX, e.clientY);
        });

        window.addEventListener("mousedown", (e) => {
            this.inputState.onMouseDown(e.button);
        });

        window.addEventListener("mouseup", (e) => {
            this.inputState.onMouseUp(e.button);
        });

        window.addEventListener("wheel", (e) => {
            this.inputState.onWheel(e.deltaY);
        });
    }

    update() {
        this.actionMap.update(this.inputState);
        this.inputState.beginFrame();
    }

    /**
     *
     * @param {String} key
     * @param {String} actionName
     */
    bindKey(key, actionName) {
        return this.actionMap.bind(
            actionName,
            new Binding({
                source: key.toLocaleLowerCase(),
                device: DEVICES.key,
                type: TYPES.boolean,
            }),
        );
    }

    /**
     *
     * @param {Number} button
     * @param {String} actionName
     * @returns {Action}
     */
    bindMouseButton(button, actionName) {
        return this.actionMap.bind(
            actionName,
            new Binding({
                source: button,
                device: DEVICES.mouse,
                type: TYPES.boolean,
            }),
        );
    }

    /**
     *
     * @param {String} actionName
     * @param {Number} scale
     * @returns {Action}
     */
    bindMouseDelta(actionName, scale = 1) {
        return this.actionMap.bind(
            actionName,
            new Binding({
                device: DEVICES.mouse,
                type: TYPES.axis,
                scale,
            }),
        );
    }

    /**
     *
     * @param {String} actionName
     * @param {Number} scale
     * @returns {Action}
     */
    bindMouseScroll(actionName, scale = 1) {
        return this.actionMap.bind(
            actionName,
            new Binding({
                device: DEVICES.mouse,
                type: TYPES.scalar,
                scale,
            }),
        );
    }

    /**
     *
     * @param {String} actionName
     * @returns {Action}
     */
    bindMousePosition(actionName) {
        return this.actionMap.bind(
            actionName,
            new Binding({
                device: DEVICES.mouse,
                type: TYPES.vector2,
            }),
        );
    }

    bindKeyAxis1d(actionName, { forward, back, scale = 1 }) {
        return this.actionMap.bind(
            actionName,
            new Binding({
                source: { forward, back },
                device: DEVICES.key,
                type: TYPES.scalar,
                scale: scale,
            }),
        );
    }

    bindKeyAxis2d(
        actionName,
        { x: { xForward, xBack }, y: { yForward, yBack }, scale = 1 },
    ) {
        return this.actionMap.bind(
            actionName,
            new Binding({
                source: {
                    x: {
                        forward: xForward,
                        back: xBack,
                    },
                    y: {
                        forward: yForward,
                        back: yBack,
                    },
                },
                device: DEVICES.key,
                type: TYPES.axis,
                scale: scale,
            }),
        );
    }

    /**
     *
     * @param {String} actionName
     * @returns {Action}
     */
    getAction(actionName) {
        return this.actionMap.actions.get(actionName);
    }
}

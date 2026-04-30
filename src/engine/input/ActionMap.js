import Action from "./Action";
import { Binding, DEVICES, TYPES } from "./Binding";
import * as THREE from "three";
import InputState from "./InputState";

/**
 * Given a binding, updates an action based on the input state at a given moment
 */
export default class ActionMap {
    /** @type {Map<String, Action>} */
    actions = new Map();

    /** @type {Map<String, Binding[]>} */
    bindings = new Map();

    /**
     * Binds input to an action.
     *
     * - Actions may have more than one binding
     * - Each name refers to only one action
     * - It is possible that bindings can conflict
     *
     * @param {string} actionName
     * @param {Binding} binding
     *
     * @returns {Action}
     */
    bind(actionName, binding) {
        if (!this.actions.has(actionName)) {
            const action = new Action(actionName, this.getDefault(binding));
            this.actions.set(actionName, action);
            this.bindings.set(actionName, [binding]);

            return action;
        } else {
            this.bindings.get(actionName).push(binding);

            return this.actions.get(actionName);
        }
    }

    /**
     *
     * @param {Binding} binding
     */
    getDefault(binding) {
        switch (binding.type) {
            case TYPES.boolean:
                return false;
            case TYPES.scalar:
                return 0;
            case TYPES.axis:
            case TYPES.vector2:
                return new THREE.Vector2(0, 0);
            default:
                return 0;
        }
    }

    /**
     *
     * @param {Binding} binding
     * @param {InputState} inputState
     * @returns
     */
    readInput(binding, inputState) {
        switch (binding.device) {
            case DEVICES.key:
                switch (binding.type) {
                    case TYPES.boolean:
                        return inputState.keys.get(binding.source) ?? false;

                    case TYPES.scalar:
                        const forward =
                            inputState.keys.get(binding.source.forward) ?? 0;
                        const back = -(
                            inputState.keys.get(binding.source.back) ?? 0
                        );

                        return (forward + back) * binding.scale;

                    case TYPES.axis:
                        const forwardX =
                            inputState.keys.get(binding.source?.x?.forward) ??
                            0;
                        const forwardY =
                            inputState.keys.get(binding.source?.y?.forward) ??
                            0;
                        const backX = -(
                            inputState.keys.get(binding.source?.x?.back) ?? 0
                        );
                        const backY = -(
                            inputState.keys.get(binding.source?.y?.back) ?? 0
                        );

                        const moveX = forwardX + backX;
                        const moveY = forwardY + backY;

                        const v = new THREE.Vector2(moveX, moveY);
                        if (v.lengthSq() > 0) v.normalize();
                        return v.multiplyScalar(binding.scale);

                    default:
                        return undefined;
                }

            case DEVICES.mouse:
                switch (binding.type) {
                    case TYPES.boolean:
                        return (
                            inputState.mouse.buttons.get(binding.source) ??
                            false
                        );

                    case TYPES.scalar:
                        return inputState.mouse.wheel * binding.scale;

                    case TYPES.axis:
                        return inputState.mouse.delta
                            .clone()
                            .multiplyScalar(binding.scale);

                    case TYPES.vector2:
                        return inputState.mouse.position.clone();
                    default:
                        return undefined;
                }
        }
    }

    /**
     *
     * @param {InputState} inputState
     */
    update(inputState) {
        for (const [actionName, action] of this.actions) {
            const bindings = this.bindings.get(actionName);

            let value = this.getDefaultFromAction(action);

            for (const binding of bindings) {
                const input = this.readInput(binding, inputState);

                if (typeof input === "boolean") {
                    value ||= input;
                } else if (typeof input === "number") {
                    value += input;
                } else if (input instanceof THREE.Vector2) {
                    value.add(input);
                }
            }

            action.update(value);
        }
    }

    getDefaultFromAction(action) {
        return action.default instanceof THREE.Vector2
            ? action.default.clone()
            : action.default;
    }
}

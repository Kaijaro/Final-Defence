import StateMachine from "./StateMachine";

/**
 * @template T
 */
export default class State {
    /**
     *
     * @param {StateMachine<T>} stateMachine
     */
    constructor(stateMachine) {
        if (new.target === State) {
            throw new Error("Unable to instantiate class State");
        }

        this.stateMachine = stateMachine;
    }

    get data() {
        return this.stateMachine.data;
    }

    // Defining these as hook methods (No not implemented exception)
    // Can be ignored (when not needed) by sub classes to reduce boilerplate

    enter() {}
    exit() {}

    /**
     *
     * @param {Number} dt
     */
    update(dt) {}
}

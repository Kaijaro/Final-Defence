import State from "./State";

/**
 * This is the (Finite) State Machine.
 *
 * @template T
 */
export default class StateMachine {
    /** @typedef {new (stateMachine:StateMachine<T>) => State<T>} StateClass */

    /**@type {State} */
    state = null;

    /**
     *
     * @param {StateClass} initialState
     * @param {T} data
     */
    constructor(initialState, data, debug = true) {
        this.data = data;
        this.debug = debug;
        this.#enterState(initialState);
    }

    /**
     *
     * @param {StateClass} StateClass
     */
    #enterState(StateClass) {
        if (this.debug) console.log(`Entering state ${StateClass.name}`);

        this.state = new StateClass(this);
        this.state.enter();
    }

    #exitState() {
        if (this.debug)
            console.log(
                `Exiting state ${this.state.__proto__.constructor.name}`,
            );

        this.state.exit();
        this.state = null;
    }

    /**
     *
     * @param {StateClass} newState
     */
    switchState(newState) {
        this.#exitState();
        this.#enterState(newState);
    }

    /**
     *
     * @param {number} dt
     */
    update(dt) {
        this.state.update(dt);
    }
}

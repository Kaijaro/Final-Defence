/**
 * Component that generates economy (bases and oil rigs have this)
 */
export class EconomySource {
    constructor({ cashPerInterval = 10, intervalInSeconds = 1 } = {}) {
        this.timeRemaining = intervalInSeconds;
        this.intervalInSeconds = intervalInSeconds;
        this.cashPerInterval = cashPerInterval;
    }
}

/**
 * object that holds the game's cash state
 */
export default class Economy {
    constructor({ initialCash = 300 } = {}) {
        this.cash = initialCash;
    }
}

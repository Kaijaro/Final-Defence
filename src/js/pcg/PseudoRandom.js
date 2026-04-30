export class PseudoRandom {
    // Standard random to get an integer within a range
    static random(min = 0, max = 1) {
        return Math.floor(Math.random() * (max - min) + min);
    }

    // Halton sequence
    static halton(base, index, min = 0, max = 1) {
        let result = 0;
        let denominator = 1;

        while (index > 0) {
            denominator *= base;
            result += (index % base) / denominator;
            index = Math.floor(index / base);
        }

        return Math.floor(result * (max - min) + min);
    }

    // Gaussian distribution using box muller transform
    static gaussian(min = 0, max = 1) {
        // Generate two random numbers
        let u1 = Math.random();
        let u2 = Math.random();

        if (u1 === 0) u1 = Number.EPSILON;

        // Box-Muller transform
        let z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);

        let mean = 0.5;
        let stddev = 0.15;

        // adjust our result based on our mean and stddev
        let result = z * stddev + mean;

        // Clamp it to be within 0 and 1
        result = Math.min(1 - Number.EPSILON, Math.max(0, result));

        // Put output in range of min and max
        let output = Math.floor(result * (max - min) + min);

        return output;
    }
}

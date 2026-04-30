import { Vector3 } from "three";

/** @template T */
class Node {
    /**
     *
     * @param {T} data
     * @param {Vector3} position
     * @param {number} index
     * @param {Path<T>} path
     */
    constructor(data, position, index, path) {
        this.data = data;
        this.position = position;
        this.index = index;
        this.path = path;
    }

    /**
     * @returns {Node<T>?}
     */
    get next() {
        if (this.isLast) return null;

        return this.path.nodes[this.index + 1];
    }

    get isLast() {
        return this.index === this.path.last.index;
    }

    get segment() {
        return [
            this.position,
            this.isLast ? this.position : this.next.position,
        ];
    }
}

/** @template T */
export default class Path {
    /** @type {Node<T>[]} */
    nodes = [];
    signature = 0;

    /**
     *
     * @param {(node:T) => Vector3} positionFn
     */
    constructor(positionFn) {
        this.positionFn = positionFn;
    }

    /**
     *
     * @param {Array<T>} list
     */
    from(list) {
        this.nodes = list.map(
            (v, i) => new Node(v, this.positionFn(v), i, this),
        );
        this.signature++;

        return this;
    }

    /**
     *
     * @param {Path<T>} path
     */
    copy(path) {
        this.nodes = path.nodes;
        this.signature++;

        return this;
    }

    get first() {
        return this.nodes?.[0];
    }

    get last() {
        return this.nodes?.[this.nodes.length - 1];
    }

    /**
     *
     * @param {Vector3} position
     */
    nearest(position) {
        if (this.nodes.length === 0) return -1;

        let minNode = this.first;
        let minDistance = minNode.position.distanceToSquared(position);

        for (let i = 1; i < this.nodes.length; i++) {
            const node = this.nodes[i];
            const distance = node.position.distanceToSquared(position);

            if (distance < minDistance) {
                minDistance = distance;
                minNode = node;
            }
        }

        return minNode.index;
    }

    /**
     *
     * @param {T} item
     */
    add(item) {
        this.nodes.push(
            new Node(item, this.positionFn(item), this.nodes.length, this),
        );
        this.signature++;
    }

    /**
     * @yields {T}
     */
    *[Symbol.iterator]() {
        for (let node of this.nodes) {
            yield node.data;
        }
    }

    /**
     *
     * @param {(val:T, i:number, node:Node<T>)} callback
     */
    forEach(callback) {
        for (let i = 0; i < this.nodes.length; i++) {
            const node = this.nodes[i];
            callback(node.data, node.index, node);
        }
    }
}

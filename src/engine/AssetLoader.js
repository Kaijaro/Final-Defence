import { SkeletonUtils } from "three/examples/jsm/Addons.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Purpose of this class is to be a cental container for loading assets once,
 * and then fetching them synchronously at any time anywhere in the game.
 *  - Load is called once by the game engine before the game starts
 *
 * The file returns an instance (singleton pattern)
 */
class AssetLoader {
    /** @type {Map<String, Group<import("three").Object3DEventMap>} */
    assets = new Map();

    async load() {
        const assetsRequests = [
            this.#loadAsset("./assets/Turret.glb"),
            this.#loadAsset("./assets/Tank-Enemy.glb"),
            this.#loadAsset("./assets/Tank-Friendly.glb"),
            this.#loadAsset("./assets/Base-Friendly.glb"),
            this.#loadAsset("./assets/Base-Enemy.glb"),
            this.#loadAsset("./assets/Turret-Enemy.glb"),
            this.#loadAsset("./assets/Pump.glb"),
        ];

        // Loads assets in parallel
        const assets = await Promise.all(assetsRequests);

        this.assets.set("Turret", assets[0].scene);
        this.assets.set("Tank-Enemy", assets[1].scene);
        this.assets.set("Tank-Friendly", assets[2].scene);
        this.assets.set("Base-Friendly", assets[3].scene);
        this.assets.set("Base-Enemy", assets[4].scene);
        this.assets.set("Turret-Enemy", assets[5].scene);
        this.assets.set("Pump", assets[6].scene);
    }

    /**
     *
     * @param {String} assetName Name of the asset to be retrieved
     */
    get(assetName) {
        return SkeletonUtils.clone(this.assets.get(assetName));
    }

    /**
     * Loads the glb file
     *
     * @param {String} assetPath
     * @returns {Promise<import("three/examples/jsm/Addons.js").GLTF>}
     */
    #loadAsset(assetPath) {
        const loader = new GLTFLoader();

        return new Promise((res) => {
            loader.load(assetPath, res);
        });
    }
}

export default new AssetLoader();

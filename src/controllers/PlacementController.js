import { CursorTag, Lifespan, Mesh, Transform } from "../ecs/Components";
import Entity from "../ecs/core/Entity";
import EntityManager from "../ecs/core/EntityManager";
import Action from "../engine/input/Action";
import InputManager from "../engine/input/InputManager";
import State from "../js/ai/decisions/state-machines/State";
import StateMachine from "../js/ai/decisions/state-machines/StateMachine";
import {
    Base,
    FriendlyUnit,
    TowerTag,
} from "../scripts/behaviors/UnitComponents";
import Economy from "../scripts/domain/Economy";
import EntityBuilder from "../scripts/entities/EntityBuilder";
import {
    LightTank,
    OilRig,
    HeavyTurret,
    HeavyTank,
    Tower,
} from "../scripts/entities/Towers";
import TerrainSetup from "../scripts/maps/TerrainSetup";
import { Tile, TileComp, TileLevel } from "../scripts/maps/TileLevel";
import { EntityLabel } from "../scripts/ui/world/EntityLabel";
import HighlightController from "./HighlightController";
import MouseController from "./MouseController";
import * as THREE from "three";

/**
 * Represents an inventory slot
 */
export class PlacementSlot {
    /**
     *
     * @param {Action} action The action that activates the slot
     * @param {Tower} tower The tower corresponding to the slot
     */
    constructor(
        action,
        tower,
        {
            onlyOn = TerrainSetup.types.grass,
            onlyNearBase = true,
            awayFromTowers = true,
        } = {},
    ) {
        this.action = action;
        this.tower = tower;

        // These are the placement constraints
        this.onlyOn = onlyOn; // Constraints to a certain tile type
        this.onlyNearBase = onlyNearBase; // Constraints to only near the bases
        this.awayFromTowers = awayFromTowers; // Prevents towers from being placed near each other
    }
}

export default class PlacementController {
    /** @type {PlacementSlot?} */
    selectedSlot = null;

    /** @type {Entity?} This is the placement preview when you're about to place a tower */
    preview = null;

    /**
     *
     * @param {EntityManager} world
     * @param {MouseController} mouse
     * @param {InputManager} inputManager
     * @param {Economy} economy
     * @param {TileLevel} tiles
     */
    constructor(world, mouse, inputManager, economy, tiles) {
        this.world = world;
        this.mouse = mouse;
        this.inputManager = inputManager;
        this.economy = economy;
        this.tiles = tiles;

        /** Query for accessing base objects */
        this.anchors = this.world.queryByComponents(
            Transform,
            Base,
            FriendlyUnit,
        );
        this.placementRadius = 15;
        this.turretRadius = 2.5;

        /**
         * Highlight components for highlighting placement
         */

        // Valid highlight
        this.highlighter = new HighlightController(this.world, {
            opacity: 0.2,
        });

        // Invalid highlight
        this.highlighterInvalid = new HighlightController(this.world, {
            opacity: 0.5,
        });

        // Mouse hit highlight
        this.highlighterSelection = new HighlightController(this.world, {
            opacity: 0.2,
        });

        // Inventory slot definitions
        this.slots = [
            new PlacementSlot(
                this.inputManager.bindKey("1", "slot-1"),
                new LightTank(),
                {
                    onlyOn: TerrainSetup.types.grass,
                    onlyNearBase: true,
                    awayFromTowers: false,
                },
            ),
            new PlacementSlot(
                this.inputManager.bindKey("2", "slot-2"),
                new HeavyTank(),
                {
                    onlyOn: TerrainSetup.types.grass,
                    onlyNearBase: true,
                    awayFromTowers: false,
                },
            ),
            new PlacementSlot(
                this.inputManager.bindKey("3", "slot-3"),
                new HeavyTurret(),
                {
                    onlyOn: TerrainSetup.types.grass,
                    onlyNearBase: true,
                    awayFromTowers: true,
                },
            ),
            new PlacementSlot(
                this.inputManager.bindKey("4", "slot-4"),
                new OilRig(),
                {
                    onlyOn: TerrainSetup.types.oil,
                    onlyNearBase: false,
                    awayFromTowers: true,
                },
            ),
        ];

        // State machine definition
        // The state machine will ref and manipulate this object
        this.fsm = new StateMachine(IdleState, this, false);
    }

    update(dt) {
        this.fsm.update(dt);
    }
}

/** @extends State<PlacementController> */
class PlacementState extends State {}

/**
 * Base state fro when not in placement mode
 */
class IdleState extends PlacementState {
    enter() {
        // Changes cursor to the default text
        const cursor = Array.from(
            this.data.world.queryByComponents(CursorTag, EntityLabel),
        )?.[0];

        if (cursor) {
            cursor
                .get(EntityLabel)
                .setText(
                    `[1 - ${this.data.slots.length}] Select Tower\n[Q] Command`,
                );
        }
    }

    /**
     * polls the slot actions until a key is pressed then switches to that state
     */
    update(dt) {
        const triggeredSlot = this.data.slots.find((s) => s.action.onStart);

        if (triggeredSlot) {
            this.data.selectedSlot = triggeredSlot;
            this.stateMachine.switchState(PlacingState);
            return;
        }
    }
}

class PlacingState extends PlacementState {
    /**
     * Changes the cursor to the selection text that provides details about the tower
     *
     * Creates the preview wireframe
     *
     * Then highlights viable placements
     */
    enter() {
        const cursor = Array.from(
            this.data.world.queryByComponents(CursorTag),
        )?.[0];

        if (cursor) {
            cursor
                .get(EntityLabel)
                .ui.setText(
                    `${this.data.selectedSlot.tower.constructor.name}\nCost: $${this.data.selectedSlot.tower.cost}`,
                );
        }
        let tile = this.data.tiles.getTileByWorld(this.data.mouse.hit);
        if (!tile) tile = this.data.tiles.getRandomTile();

        this.data.preview = this.data.selectedSlot.tower.buildPreview(
            this.data.world,
            tile,
        );

        /** @type {Set<Tile>} */
        this.validTiles = new Set();
        const slot = this.data.selectedSlot;

        for (const vert of this.data.tiles.graph.vertices.values()) {
            const tile = vert.data;

            const constraintNearTower =
                !slot.awayFromTowers || !this.isTooCloseToTower(tile);

            const constraintTileType =
                !Boolean(slot.onlyOn) ||
                slot.onlyOn === tile.entity.get(TileComp).type;

            const constraintNearBase =
                !slot.onlyNearBase || this.isNearFriendlyBase(tile);

            const constraintMet =
                constraintNearTower && constraintTileType && constraintNearBase;

            if (!constraintNearBase) {
                this.data.highlighterInvalid.highlight(tile.entity, {
                    color: "black",
                });
                continue;
            }

            if (constraintMet) {
                this.validTiles.add(tile);
                this.data.highlighter.highlight(tile.entity, {
                    color: "blue",
                });
            } else {
                this.data.highlighterInvalid.highlight(tile.entity, {
                    color: "red",
                });
            }
        }
    }

    canAffordTower() {
        return this.data.economy.cash >= this.data.selectedSlot.tower.cost;
    }

    /**
     * @param {Tile} tile
     */
    isNearFriendlyBase(tile) {
        if (!tile) return false;

        const tilePos = tile.entity.get(Transform).position;

        for (const e of this.data.anchors) {
            const pos = e.get(Transform).position;
            const distSq = pos.distanceToSquared(tilePos);

            if (
                distSq <=
                this.data.placementRadius * this.data.placementRadius
            ) {
                return true;
            }
        }

        return false;
    }

    isTooCloseToTower(tile) {
        if (!tile) return false;
        const tilePos = tile.entity.get(Transform).position;

        for (const e of this.data.world.queryByComponents(TowerTag)) {
            const pos = e.get(Transform).position;
            const distSq = pos.distanceToSquared(tilePos);

            if (distSq <= this.data.turretRadius * this.data.turretRadius) {
                return true;
            }
        }
    }

    /**
     *
     * Applies a color to the wireframe preview
     *
     * All previews are assumed to be a wireframe
     *
     * @param {THREE.Mesh} root
     */
    applyPreviewColor(root, { color = 0xffffff, opacity = 0.5 } = {}) {
        root.traverse((child) => {
            if (child.isMesh) {
                child.material = new THREE.MeshBasicMaterial({
                    color,
                    wireframe: true,
                    transparent: true,
                    opacity,
                    depthWrite: false,
                });
            }
        });
    }

    update(dt) {
        /**
         * polling for input changes
         *
         * changing selection if found
         */
        const triggeredSlot = this.data.slots.find((s) => s.action.onStart);

        if (triggeredSlot) {
            // Same slot -> deselect
            if (this.data.selectedSlot == triggeredSlot) {
                this.data.selectedSlot = null;
                this.stateMachine.switchState(IdleState);
                return;
            }

            // different slot -> switch and re-enter state
            this.data.selectedSlot = triggeredSlot;
            this.stateMachine.switchState(PlacingState);
            return;
        }

        // Gets current hovering tile and whether you can place on it
        const tile = this.data.tiles.getTileByWorld(this.data.mouse.hit);
        const canAfford = this.canAffordTower();
        const canPlace = this.validTiles.has(tile);

        // Modifies wireframe color based on tile information and constraints
        const meshComp = this.data.preview.get(Mesh);

        this.applyPreviewColor(meshComp.mesh, {
            color: canPlace && canAfford ? "green" : "red",
            opacity: 0.75,
        });

        if (tile) {
            // Moves preview to hovered tile
            this.data.preview.get(Transform).position = tile.top.add(
                new THREE.Vector3(0, 0.5, 0),
            );

            // Highlights the tile
            this.data.highlighterSelection.highlightSingle(tile.entity, {
                color: canPlace ? "green" : "red",
                opacity: 0.4,
            });

            // Click event decision
            if (this.data.mouse.lmb.onStart) {
                if (!canPlace) {
                    this.error(tile, "Can't Place Here");
                } else if (!canAfford) {
                    this.error(
                        tile,
                        `Need $${this.data.selectedSlot.tower.cost - this.data.economy.cash} More`,
                    );
                } else {
                    this.data.selectedSlot.tower.build(this.data.world, tile);
                    this.data.economy.cash -= this.data.selectedSlot.tower.cost;
                    this.stateMachine.switchState(PlacingState);
                }
            }
        }
    }

    /**
     *
     * @param {Tile} tile
     */
    error(tile, message) {
        new EntityBuilder(this.data.world)
            .add(
                new Transform({
                    position: tile.top.add(new THREE.Vector3(0, 1, 0)),
                }),
            )
            .add(new EntityLabel(message))
            .add(new Lifespan(1))
            .build();
    }

    exit() {
        this.data.preview.delete();
        this.data.preview = null;

        this.data.highlighter.clearHighlights();
        this.data.highlighterSelection.clearHighlights();
        this.data.highlighterInvalid.clearHighlights();
    }
}

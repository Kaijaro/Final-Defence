import { PlacementSlot } from "../../../controllers/PlacementController";

export default class PlacementUI {
    constructor(root) {
        this.el = document.createElement("div");

        this.el.style.position = "absolute";
        this.el.style.top = "40px";
        this.el.style.left = "5em";
        this.el.style.color = "white";
        this.el.style.textAlign = "left";

        root.appendChild(this.el);

        this.update({
            selectedSlot: null,
            mode: "Idle",
        });
    }

    /**
     * @param {{
     *  selectedSlot: PlacementSlot,
     *  mode: string
     * }} state
     */
    update({ selectedSlot, mode }) {
        if (!selectedSlot) {
            this.el.textContent = `Mode: ${mode}\nSelected: None`;
            return;
        }

        const tower = selectedSlot.tower;

        this.el.textContent =
            `Mode: ${mode}\n` +
            `Selected: ${tower.constructor.name}\n` +
            `Cost: $${tower.cost}`;
    }
}

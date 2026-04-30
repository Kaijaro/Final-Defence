export default class CashUI {
    value = null;

    constructor(root) {
        this.el = document.createElement("div");
        this.el.style.position = "absolute";
        this.el.style.bottom = "24px";
        this.el.style.left = "24px";

        this.el.style.color = "white";
        this.el.style.fontSize = "30px";
        this.el.style.textAlign = "center";
        this.el.style.fontFamily = "system-ui, sans-serif";
        this.el.style.fontWeight = "600";
        this.el.style.letterSpacing = "0.5px";

        this.el.style.minWidth = "80px";
        this.el.style.display = "inline-block";

        this.el.style.padding = "8px 12px";
        this.el.style.borderRadius = "8px";
        this.el.style.backdropFilter = "blur(6px)";
        this.el.style.boxShadow = "0 4px 12px rgba(0,0,0,0.4)";
        this.el.style.backgroundColor = "rgba(0, 0, 0, .5)";
        this.el.style.transition = "transform 0.1s ease";

        root.appendChild(this.el);

        this.update(0);
    }

    update(value) {
        const newValue = Math.round(value);
        if (newValue === this.value) return;

        this.value = newValue;
        this.el.textContent = `$${newValue}`;

        this.el.style.transform = "scale(1.05)";
        setTimeout(() => {
            this.el.style.transform = "scale(1)";
        }, 100);
    }
}

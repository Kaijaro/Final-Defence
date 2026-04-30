export default class UIManager {
    constructor() {
        this.root = document.createElement("div");
        this.root.classList.add("screen-root");
        document.body.appendChild(this.root);
    }
}

export default class MenuScreenUI {
    constructor(startEvent) {
        this.container = document.getElementById("menu-screen");
        this.content = document.getElementById("menu-content");

        this.startBtn = document.getElementById("start-btn");
        this.show();

        this.listener = () => {
            this.hide();

            this.startBtn.removeEventListener("click", this.listener);

            startEvent?.();
        };

        this.startBtn.addEventListener("click", this.listener);
    }

    show() {
        this.container.classList.add("active");
        this.content.classList.add("active");
    }

    hide() {
        this.container.classList.remove("active");
        this.content.classList.remove("active");
    }
}

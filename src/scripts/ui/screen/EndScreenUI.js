export default class EndScreenUI {
    constructor(restartEvent, menuEvent) {
        this.container = document.getElementById("end-screen");
        this.content = document.getElementById("end-content");

        this.listener = (e) => {
            if (e.target.id === "menu") {
                document.removeEventListener("click", this.listener);
                this.hide();
                restartEvent?.();
            }
            if (e.target.id === "restart") {
                document.removeEventListener("click", this.listener);
                this.hide();
                menuEvent?.();
            }
        };

        document.addEventListener("click", this.listener);
    }

    showWin() {
        this.content.innerHTML = `
            <h2>You Destroyed The Enemy Bases</h2>
            <button id="menu">Main Menu</button>
            <button id="restart">Restart Level</button>
        `;
        this.container.classList.add("active");
        this.content.classList.add("active");
    }

    showLose() {
        this.content.innerHTML = `
            <h2>Your Base Was Destroyed!</h2>
            <button id="menu">Main Menu</button>
            <button id="restart">Restart Level</button>
        `;
        this.container.classList.add("active");
        this.content.classList.add("active");
    }

    hide() {
        this.container.classList.remove("active");
        this.content.classList.remove("active");
    }
}

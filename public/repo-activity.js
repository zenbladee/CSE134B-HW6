const COUNT_KEY = "hw6-commit-count";
const API_BASE = "https://api.github.com/repos";

/* Page control: restore the saved preference BEFORE the element upgrades */
const controls = document.querySelector("#activity-controls");
const select = document.querySelector("#commit-count");
const activity = document.querySelector("repo-activity");

if (controls && select && activity) {
    let saved = null;
    try {
        saved = localStorage.getItem(COUNT_KEY);
    } catch (error) {
        console.error("Could not read the saved commit count.", error);
    }
    if (["1", "2", "3", "4", "5"].includes(saved)) {
        activity.setAttribute("count", saved);
    }
    select.value = activity.getAttribute("count");
    controls.hidden = false; // only shown when JavaScript is running

    select.addEventListener("change", () => {
        activity.setAttribute("count", select.value);
        try {
            localStorage.setItem(COUNT_KEY, select.value);
        } catch (error) {
            console.error("Could not save the commit count.", error);
        }
    });
}

class RepoActivity extends HTMLElement {
    static observedAttributes = ["count"];

    connectedCallback() {
        this.requestId = 0;

        this.status = document.createElement("p");
        this.status.setAttribute("role", "status");

        this.list = document.createElement("ul");

        this.retry = document.createElement("button");
        this.retry.type = "button";
        this.retry.textContent = "Try again";
        this.retry.hidden = true;
        this.retry.addEventListener("click", () => this.load());

        this.append(this.status, this.list, this.retry);
        this.built = true;
        this.load();
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (this.built && oldValue !== newValue) {
            this.load();
        }
    }

    getCount() {
        const n = Number(this.getAttribute("count"));
        return Number.isInteger(n) && n >= 1 && n <= 5 ? n : 3;
    }

    async load() {
        const id = ++this.requestId; // ignore stale responses
        const repo = this.getAttribute("repo");
        this.status.textContent = "Loading recent commits...";
        this.list.replaceChildren();
        this.retry.hidden = true;

        try {
            const response = await fetch(
                `${API_BASE}/${repo}/commits?per_page=${this.getCount()}`
            );
            if (!response.ok) {
                throw new Error(`HTTP status ${response.status}`);
            }
            const data = await response.json();
            if (!Array.isArray(data)) {
                throw new Error("Expected a list of commits.");
            }
            if (id !== this.requestId) return;

            for (const item of data) {
                const message = item?.commit?.message;
                if (typeof message !== "string") continue;

                const li = document.createElement("li");
                const url = item.html_url;
                const text = message.split("\n")[0];
                if (typeof url === "string" && url.startsWith("https://github.com/")) {
                    const a = document.createElement("a");
                    a.href = url;
                    a.target = "_blank";
                    a.rel = "noopener noreferrer";
                    a.textContent = text; // textContent keeps API data from being treated as HTML
                    li.append(a);
                } else {
                    li.textContent = text;
                }

                const date = item?.commit?.author?.date;
                if (typeof date === "string" && !Number.isNaN(Date.parse(date))) {
                    const time = document.createElement("time");
                    time.dateTime = date;
                    time.textContent = ` (${new Date(date).toLocaleDateString()})`;
                    li.append(time);
                }
                this.list.append(li);
            }

            this.status.textContent = this.list.children.length
                ? `Showing the ${this.list.children.length} most recent commits.`
                : "No commits found.";
        } catch (error) {
            if (id !== this.requestId) return;
            console.error("Could not load commits", error);
            this.status.textContent =
                "Could not load recent activity. Check your connection and try again.";
            this.retry.hidden = false;
            this.retry.focus();
        }
    }
}

customElements.define("repo-activity", RepoActivity);
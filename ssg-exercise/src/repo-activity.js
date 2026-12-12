const GITHUB_API = "https://api.github.com/repos/";
const REQUEST_TIMEOUT_MS = 8000;
const COMMITS_TO_FETCH = 15;
const COMMITS_TO_SHOW = 5;
const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/;

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

function safeGithubUrl(value) {
    if (typeof value !== "string") {
        return null;
    }
    try {
        const url = new URL(value);
        return url.protocol === "https:" && url.hostname === "github.com" ? url.href : null;
    } catch (error) {
        return null;
    }
}

// keeps only the fields we use, and skips any commit that's missing one
function parseCommits(data) {
    if (!Array.isArray(data)) {
        throw new Error("The response wasn't a list of commits.");
    }

    const commits = [];
    for (const item of data) {
        const message = item?.commit?.message;
        const date = new Date(item?.commit?.author?.date);
        const url = safeGithubUrl(item?.html_url);
        if (typeof item?.sha !== "string" || typeof message !== "string" || message.trim() === "" || isNaN(date) || !url) {
            continue;
        }
        commits.push({
            sha: item.sha.slice(0, 7),
            title: message.trim().split("\n")[0],
            date: date,
            url: url,
            merge: Array.isArray(item.parents) && item.parents.length > 1
        });
    }

    if (commits.length === 0) {
        throw new Error("The response didn't include any commits.");
    }
    return commits;
}

class RepoActivity extends HTMLElement {
    static get observedAttributes() {
        return ["hide-merges"];
    }

    constructor() {
        super();
        this.commits = [];
        this.loading = false;
        this.error = null;
        this.built = false;
        this.loadedAt = null;
    }

    connectedCallback() {
        if (!this.built) {
            this.repo = this.getAttribute("repo") || "";
            this.build();
            this.built = true;
            this.loadCommits();
        }
        this.render();
    }

    attributeChangedCallback(name) {
        if (name === "hide-merges" && this.built) {
            this.render();
        }
    }

    build() {
        this.replaceChildren();

        this.summaryEl = document.createElement("p");
        this.summaryEl.className = "repo-summary";
        this.appendChild(this.summaryEl);

        this.listEl = document.createElement("ol");
        this.listEl.className = "repo-commits";
        this.appendChild(this.listEl);

        const controls = document.createElement("div");
        controls.className = "repo-controls";

        this.refreshButton = document.createElement("button");
        this.refreshButton.type = "button";
        this.refreshButton.textContent = "Check for new commits";
        this.refreshButton.addEventListener("click", () => this.loadCommits());
        controls.appendChild(this.refreshButton);

        this.historyLink = document.createElement("a");
        this.historyLink.textContent = "View full history on GitHub";
        this.historyLink.target = "_blank";
        this.historyLink.rel = "noopener noreferrer";
        controls.appendChild(this.historyLink);

        this.appendChild(controls);

        this.statusEl = document.createElement("p");
        this.statusEl.className = "repo-status";
        this.statusEl.setAttribute("role", "status");
        this.appendChild(this.statusEl);

        this.retryButton = document.createElement("button");
        this.retryButton.type = "button";
        this.retryButton.className = "repo-retry";
        this.retryButton.textContent = "Try again";
        this.retryButton.hidden = true;
        this.retryButton.addEventListener("click", () => this.loadCommits());
        this.appendChild(this.retryButton);
    }

    async loadCommits() {
        if (this.loading) {
            return;
        }
        if (!REPO_PATTERN.test(this.repo)) {
            this.error = "This project doesn't name a valid GitHub repository.";
            this.render();
            return;
        }

        this.retrying = document.activeElement === this.retryButton;
        this.loading = true;
        this.error = null;
        this.render();

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

        try {
            const response = await fetch(`${GITHUB_API}${this.repo}/commits?per_page=${COMMITS_TO_FETCH}`, {
                headers: { Accept: "application/vnd.github+json" },
                signal: controller.signal
            });

            if (response.status === 403 || response.status === 429) {
                throw new Error("GitHub's request limit was reached. Wait a few minutes, then try again.");
            }
            if (response.status === 404) {
                throw new Error("GitHub couldn't find this repository.");
            }
            if (!response.ok) {
                throw new Error(`GitHub responded with HTTP status ${response.status}.`);
            }

            let data;
            try {
                data = await response.json();
            } catch (error) {
                throw new Error("The response wasn't valid JSON.");
            }

            this.commits = parseCommits(data);
            this.loadedAt = new Date();
        } catch (error) {
            if (error.name === "AbortError") {
                this.error = "The request timed out.";
            } else if (error instanceof TypeError) {
                this.error = "Network error. Check your connection.";
            } else {
                this.error = error.message;
            }
        } finally {
            clearTimeout(timer);
            this.loading = false;
            this.render();
            if (this.retrying && this.retryButton.hidden) {
                this.refreshButton.focus();
            }
            this.retrying = false;
        }
    }

    render() {
        const hideMerges = this.hasAttribute("hide-merges");
        const visible = this.commits.filter((commit) => !(hideMerges && commit.merge)).slice(0, COMMITS_TO_SHOW);
        const hiddenCount = hideMerges ? this.commits.filter((commit) => commit.merge).length : 0;

        this.historyLink.href = `https://github.com/${this.repo}/commits`;

        // summary line: when the project last changed
        if (this.commits.length > 0) {
            this.summaryEl.textContent = `Last commit: ${DATE_FORMAT.format(this.commits[0].date)}`;
        } else {
            this.summaryEl.textContent = this.loading ? "Loading the latest commits from GitHub…" : "No commits loaded yet.";
        }

        // list of commits, built with textContent so commit messages can't inject markup
        this.listEl.replaceChildren();
        for (const commit of visible) {
            const item = document.createElement("li");

            const link = document.createElement("a");
            link.href = commit.url;
            link.textContent = commit.title;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            item.appendChild(link);

            const meta = document.createElement("span");
            meta.className = "repo-commit-meta";
            const time = document.createElement("time");
            time.dateTime = commit.date.toISOString();
            time.textContent = DATE_FORMAT.format(commit.date);
            meta.append(time, ` · ${commit.sha}`);
            if (commit.merge) {
                meta.append(" · merge");
            }
            item.appendChild(meta);

            this.listEl.appendChild(item);
        }
        this.listEl.hidden = visible.length === 0;

        this.refreshButton.disabled = this.loading;
        this.setAttribute("aria-busy", String(this.loading));
        this.retryButton.hidden = !(this.error || (this.loading && this.retrying));
        this.retryButton.setAttribute("aria-disabled", String(this.loading));

        const view = hideMerges ? `${hiddenCount} merge commits hidden` : "all commits";
        let message;
        if (this.loading) {
            message = "Checking GitHub for new commits…";
        } else if (this.error) {
            message = `Couldn't load commits. ${this.error}`;
            if (this.commits.length > 0) {
                message += " Showing the commits loaded earlier.";
            }
        } else {
            message = `Showing ${visible.length} latest commits · ${view}`;
        }
        this.statusEl.textContent = message;
        this.statusEl.classList.toggle("is-error", Boolean(this.error) && !this.loading);
    }
}

customElements.define("repo-activity", RepoActivity);

const MERGES_STORAGE_KEY = "repo-activity-merges";
const MERGE_MODES = ["show", "hide"];
const DEFAULT_MERGE_MODE = "show";

function readSavedMergeMode() {
    try {
        const saved = localStorage.getItem(MERGES_STORAGE_KEY);
        return MERGE_MODES.includes(saved) ? saved : DEFAULT_MERGE_MODE;
    } catch (error) {
        return DEFAULT_MERGE_MODE;
    }
}

function saveMergeMode(mode) {
    try {
        localStorage.setItem(MERGES_STORAGE_KEY, mode);
    } catch (error) {
        console.warn("Couldn't save the merge commit preference.", error);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const activity = document.querySelector("repo-activity");
    const toggle = document.querySelector("#toggle-merges");
    if (!activity || !toggle) {
        return;
    }

    function applyMergeMode(mode) {
        activity.toggleAttribute("hide-merges", mode === "hide");
        toggle.setAttribute("aria-pressed", String(mode === "hide"));
    }

    toggle.addEventListener("click", () => {
        const mode = activity.hasAttribute("hide-merges") ? "show" : "hide";
        applyMergeMode(mode);
        saveMergeMode(mode);
    });

    applyMergeMode(readSavedMergeMode());
    toggle.hidden = false;
});

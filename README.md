# Brian Gasca Portfolio (CSE 134B HW6)

## Links

- Repository: <https://github.com/briangasca/cse134b-hw6>
- Deployed site: <https://reliable-dango-f6b41e.netlify.app/>
- Projects collection index: <https://reliable-dango-f6b41e.netlify.app/projects/>
- Web Component page (Axon): <https://reliable-dango-f6b41e.netlify.app/projects/axon/>
- About: <https://reliable-dango-f6b41e.netlify.app/about/>
- Contact: <https://reliable-dango-f6b41e.netlify.app/contact/> (no-JS version at <https://reliable-dango-f6b41e.netlify.app/contact/no-js/>)
- Experiments: <https://reliable-dango-f6b41e.netlify.app/experiments/>

## Build instructions

The site is built with Eleventy 3 from the repository root. Requires **Node.js 18 or newer** (Netlify builds with Node 22; tested locally with Node 24).

Install dependencies from the lockfile:

```bash
npm ci
```

Build the site into the `_site/` output folder:

```bash
npm run build
```

Build and preview locally at <http://localhost:8080/>:

```bash
npm start
```

Netlify runs `npm run build` and publishes `_site/` (see `netlify.toml`). `_site/` and `node_modules/` are not committed.

## Site structure

- **Home** (`src/index.njk`)
- **About** (`src/about.njk`)
- **Projects** index (`src/projects.njk`) and one detail page per project, generated from the Markdown files in `src/projects/` with the shared `layouts/project.njk` template
- **Contact** (`src/contact.njk`, plus `contact-no-js.njk`)
- **Experiments** (`src/experiments.njk`): class demos and the HW5 Fact Box, labeled as experiments

All pages use the same layout, `src/_includes/layouts/base.njk`, which includes the shared header/nav (`header.njk`) and footer (`footer.njk`). Each page lists its own stylesheets and scripts in its front matter; `shared_style.css` and `theme.js` load on every page. To check the shared footer, edit `src/_includes/footer.njk` with `npm start` running and refresh any page.

### Projects collection

Each project is one Markdown file in `src/projects/`. Its front matter holds the `title`, `summary`, `dates`, `technologies`, an optional `image`, `imageAlt` and `repo`, and an `order` number for sorting. The body holds the detail page's longer description and "My contribution" list.

- `eleventy.config.js` builds the `projects` collection from `src/projects/*.md`, sorted by `order`.
- `src/projects/projects.json` gives every entry the shared `layouts/project.njk` template and the URL `/projects/<file name>/`.
- `src/projects.njk` loops over the collection to build the index at `/projects/`.

To add a project, add a new `.md` file to `src/projects/` and rebuild. It appears on the index and gets its own page, e.g. `src/projects/ucsdelivery.md` → `/projects/ucsdelivery/`.

## Design note: Repo Activity

**Visitor goal.** A recruiter or developer reading about one of my projects wants to know whether it's still active and what I've been actively changing. The `<repo-activity>` component sits on the project's detail page, under the heading "Latest changes on GitHub". Route: Home → "Explore my projects" (or Projects in the nav) → Axon.

**Where it appears.** `layouts/project.njk` adds the component to any project whose Markdown front matter has `repo:` (currently `src/projects/axon.md`, `repo: briangasca/axon`). Projects with private code say so instead. The Projects index notes which projects show live commits.

**Tracing a request.**

1. On load, or when the visitor presses **Check for new commits**, `loadCommits()` fetches `https://api.github.com/repos/{repo}/commits?per_page=15` with a 8 second `AbortController` timeout.
2. It checks `response.ok`, with specific messages for GitHub's rate limit (403/429) and a missing repo (404), and parses the JSON in its own `try`/`catch` function.
3. `parseCommits()` keeps only the fields it uses. Each commit needs a `sha`, a non-empty message, a valid date, and an `html_url` on `https://github.com`. Invalid entries are skipped, and an empty result is treated as an error.
4. `render()` shows "Last commit: <date>" and the five latest commits. Each has its first message line as a link, plus the date and short SHA. All text is set with `textContent`.

**Page control.** The **Hide merge commits** button outside the component toggles the observed `hide-merges` attribute (`aria-pressed` shows the state). The choice is saved in `localStorage` under `repo-activity-merges` and restored on every project page.

**Feedback.**

- *Loading:* the status line reads "Checking GitHub for new commits…", the button is disabled, and the component has `aria-busy="true"`.
- *Success:* the status line, a `role="status"` live region, reads e.g. "Showing 5 latest commits · 5 merge commits hidden".
- *Failure:* the status line turns the error colour and explains what happened, e.g. "Couldn't load commits. Network error. Check your connection." Commits loaded earlier stay on screen. A **Try again** button appears, and after a successful retry focus returns to **Check for new commits**.

**Theme and fallback.** The colours come from `--repo-activity-*` custom properties, set from the site's theme variables in `shared_style.css`, so the component follows the light/dark toggle. Without JavaScript, the element's child content stays visible and links to the repo's commit history on GitHub, and the toggle stays hidden.

## Design note: Fact Box

**Visitor goal.** A visitor to the Experiments page wants a fun fact. Read a random fact, browse the ones they've already seen, and choose whether to see where each fact came from.

**Tracing requesting a new fact.**

1. The visitor picks "Random fact" or "Fact of the day" from the **Fact type** select and presses **Get a fact**. The button's click handler calls `loadFact()`
2. `loadFact()` sets the component to loading and calls `fetch()` on `https://uselessfacts.jsph.pl/api/v2/facts/{type}?language=en` with an 8-second timeout from an `AbortController`.
3. The component checks `response.ok`, parses the JSON in its own `try`/`catch`, and validates the fields it uses in `parseFact()`: `text` must be a non-empty string, `source` falls back to "Unknown source", and `permalink` is kept only if it is an `https:` URL.
4. The fact is added to the history and `render()` updates the existing elements in place. The fact text is set with `textContent`, the details line shows the type and source, and the status line and the Previous/Next buttons update.

**What the visitor sees.**

- The status line reads "Loading a random fact…". The **Get a fact** button and the select are disabled, and the fact area has `aria-busy="true"`. On first load, the fact area reads "Fetching your first fact…".
- The new fact appears, and the status line reads, for example, "Fact 3 of 3 · Full view". The status line is a `role="status"` live region, so screen readers announce the change.
- The status line turns the error colour and explains the problem, for example "Couldn't load a fact. The request timed out." (network error, HTTP error, invalid JSON, and missing text each get their own message). Any facts already loaded stay on screen, and a **Try again** button appears. When it succeeds, the error and the button disappear, and keyboard focus moves back to **Get a fact**.

## Portfolio Walkthrough

Paths like `/projects/axon/` are relative to the deployed site. My checks below were done on the build preview (`npm start`).

### 1. Visitor task and design decisions

- **Who and what:** I'd want recruiters and developers to see what I've built and whether a project is still active.
- **Route:** Home → "Explore my projects" (or **Projects** in the nav) → **Axon** → "Latest changes on GitHub". Controls: **Check for new commits**, **Hide merge commits**, and each commit link.
- **Placement:** the component sits on the project's own detail page, right after "My contribution", because that's where a visitor is asking "is this real and current?". It shows the last commit date and recent commit messages, with links to the code.
- **Files:** shared layout [`base.njk`](src/_includes/layouts/base.njk) + [`header.njk`](src/_includes/header.njk) + [`footer.njk`](src/_includes/footer.njk). Page content in `src/*.njk` and [`src/projects/*.md`](src/projects/). Detail template [`project.njk`](src/_includes/layouts/project.njk). Component [`repo-activity.js`](src/repo-activity.js) + [`repo-activity.css`](src/styles/repo-activity.css).
- **Build vs. browser:** at build time Eleventy writes static HTML for every page, including one page per Markdown project, and adds the `<repo-activity>` markup only when a project has `repo:` (`project.njk` line 21). In the browser, `repo-activity.js` defines the element, fetches the commits from the GitHub API, and updates the list in place without reloading.

### 2. Testing and failure recovery

- **Success:** "Last commit: Apr 27, 2026", 5 linked commits, status "Showing 5 latest commits · all commits".
- **Blocked:** I replaced `fetch` with an error in the console, then pressed **Check for new commits**. The status turned red and displayed stuff like: "Couldn't load commits. Network error. Check your connection. Showing the commits loaded earlier." The old list stayed and **Try again** appeared.
- **Unblocked + retry:** I restored `fetch` and pressed **Try again**. The list and status updated without a reload, the error cleared, and focus moved back to **Check for new commits**.
- **JavaScript disabled:** the nav, the full project text, and the "Latest changes" heading and explanation are still there. The component shows a "view the commit history on GitHub" link, and the toggle stays hidden.
- **Code:** error handling in `repo-activity.js` lines 146–172, retry button and focus on lines 178 and 227, fallback markup and the `hidden` toggle in `project.njk` lines 26–29.

### 3. Technical explanation - B. Fetch and error handling

`fetch()` only rejects when the request can't complete (offline, DNS, CORS, abort). A 404 is still a valid HTTP response, so the promise resolves with `response.ok === false`. My component checks the status itself in [`repo-activity.js`](src/repo-activity.js) lines 146–154: 403/429 → rate-limit message, 404 → "GitHub couldn't find this repository.", any other non-OK status → "GitHub responded with HTTP status N." Each check throws, so the `catch` on line 165 handles it like a network error. The visitor sees "Couldn't load commits. GitHub couldn't find this repository." in the error colour, with a **Try again** button.

### 4. Changed requirement - A. The API is frequently unavailable

- **Design:** always show the last good data, clearly dated, instead of an empty box.
- **Approach:** in `repo-activity.js`, after a successful `parseCommits()`, save the commits and a `savedAt` time in `localStorage` (key per repo). On load, show the cached list right away with "Saved from GitHub on <date>, checking for updates…", then fetch. If the fetch fails, keep the cached list and say "GitHub is unavailable. Showing commits saved on <date>." with **Try again**. Show the "live" status only after a successful fetch. A build-time copy is another option: fetch in an Eleventy `_data` file so every build has a static snapshot.
- **Visitor/maintainer:** visitors always get something useful and can tell how current it is. The maintainer gets one extra cache-reading path to keep in sync with `parseCommits()`.
- **Tradeoff:** cached data can be stale, and a first-time visitor has no cache.
- **Testing:** load once, block `api.github.com` in DevTools (Network → block request URL), reload, and confirm the saved list and its date appear. Then unblock, retry, and confirm the "live" status. Also test with an empty cache and with corrupt JSON in storage.

### 5. Evaluate an AI code review

[`repo-activity.js`](src/repo-activity.js) reviewed by Claude Sonnet 5.5 for this part of the assignment, below is what it said:

![AI code review response](screenshots/ai-review.jpg)

- **What it recommended:** replace the raw `"show"`/`"hide"` strings with one `MERGE_MODE` object and derive `MERGE_MODES` from it.
- **Supports it:** the strings do repeat on lines 250, 251, 278, 279 and 283. It was also right that the constants and the `try`/`catch` helpers are already easy to maintain.
- **Contradicts it:** the component itself only knows a boolean `hide-merges` attribute (`observedAttributes` on line 52, `hasAttribute` on line 185). A third mode like "dim" would need component changes, not just a new constant, which the AI half-admits in its tradeoff. A typo would also not be "caught quickly" without a linter. To answer its missing-context question: the toggle starts `hidden` in [`project.njk`](src/_includes/layouts/project.njk) line 29, and the script un-hides it.
- **Decision: reject for now.** With two values, an object adds indirection without real safety, and `readSavedMergeMode()` already rejects bad stored values. I'd revisit it if the setting grew beyond two modes.
- **What I'd test before any change:** set `localStorage["repo-activity-merges"]` to `"foo"` and reload (it should fall back to show-all). Click the toggle and check that `hide-merges` and `aria-pressed` both flip. Reload and confirm the choice persists.

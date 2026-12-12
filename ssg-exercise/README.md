## Commands

Run these from inside `ssg-exercise/`.

Install dependencies:

```bash
npm install
```

Build the site into `_site/`:

```bash
npm run build
```

Build and preview locally:

```bash
npm start
```

Then open the pages:

- Home: <http://localhost:8080/>
- About: <http://localhost:8080/about/>
- Projects: <http://localhost:8080/projects/>
- Contact: <http://localhost:8080/contact/> (no-JS version at <http://localhost:8080/contact/no-js/>)
- Experiments: <http://localhost:8080/experiments/>

## Projects collection

Each project is one Markdown file in `src/projects/`. Its front matter holds the `title`, `summary`, `dates`, `technologies`, an optional `image` and `imageAlt`, and an `order` number for sorting. The body holds the detail page's longer description and "My contribution" list.

- `eleventy.config.js` builds the `projects` collection from `src/projects/*.md`, sorted by `order`.
- `src/projects/projects.json` gives every entry the shared `layouts/project.njk` template and the URL `/projects/<file name>/`.
- `src/projects.njk` loops over the collection to build the index at `/projects/`.

To add a project, add a new `.md` file to `src/projects/` and rebuild. It appears on the index and gets its own page, e.g. `src/projects/ucsdelivery.md` → <http://localhost:8080/projects/ucsdelivery/>.

## Shared sections

Every page uses `src/_includes/layouts/base.njk`, which pulls in:

- `src/_includes/header.njk`: site name, navigation, and `aria-current` on the current page
- `src/_includes/footer.njk`: footer address

Each page lists its own stylesheets and scripts in its front matter. `shared_style.css` and `theme.js` load on every page.

## Checking the shared footer

1. Edit `src/_includes/footer.njk`, e.g. change the text after "Computer Science, UC San Diego".
2. With `npm start` running, Eleventy rebuilds automatically
3. Refresh any page. Every page shows the new footer.

# Decisions

Why the site is built the way it is. Each entry gives the month of the decision, the choice and its reasons, and any
options that were rejected. How the code works is in [architecture.md](architecture.md).

When a choice changes, add a dated note to its entry. Keep the old reasons, so the next reader can see what changed.

## How the pages are built

### No UI framework runs the pages (2026-08)

The site has four static pages and no shared state. What it does have is a lot of animation by hand: it measures
heights, starts each stroke when the last one ends, scrolls every frame and types text on timers. A UI framework helps
with none of that, so behaviour stays in plain `mount-*` modules, and the conventions in
[architecture.md](architecture.md) do a framework's job.

### Templates are TSX, rendered by Preact (2026-10)

The HTML first came from a hand-made `html` tagged template, and nothing checked the markup inside it. TSX components
are better in three ways:

- The compiler checks tags, attributes and props, and the editor completes them.
- JSX has fixed whitespace rules, so the HTML does not change when the source is indented differently. The one catch: a
  space between inline elements on two lines needs `{" "}`.
- Preact escapes every value. Raw HTML goes in only through `dangerouslySetInnerHTML`.

`preact-render-to-string` runs only at build time. In the browser, Preact's `render()` builds the typing carets in the
Home terminal and the console replies, for about 10 KB.

Rejected:

- `@kitajs/html`: it does not escape text unless each element asks for it.
- Astro: in October 2026, its type checker did not support TypeScript 7
  ([withastro/astro#17268](https://github.com/withastro/astro/issues/17268)), and oxfmt cannot format `.astro` files.
  The Preact components can move into Astro later.

### One real HTML file per page, not hash routing (2026-09)

The site was first one document with URLs such as `/#work`. That had three costs:

- Every shared link previewed as Home, because preview bots ignore the part after `#` and do not run script.
- Screen readers heard nothing on a page change.
- The skip link had to be a script button, because any `#target` changed the page.

GitHub Pages serves `work/index.html` for `/work/`, so real paths need no rewrite rules. A full page load on each click
was the cost of the change, and swup removes it (see below). Old `/#work` links now show Home. None had been shared, so
there is no redirect.

### The build makes the HTML files in memory (2026-10)

The HTML files used to sit at the project root, next to the config files. Now
[`entry-prerender.tsx`](../src/entry-prerender.tsx) renders them from the page list, and
[`generated-html-plugin.ts`](../vite-plugins/generated-html-plugin.ts) gives them to Vite.

Rejected: a folder of HTML files with Vite's `root` set to it. It kept four near-identical HTML files in the repository
and needed four settings that differ from Vite's defaults.

The cost: Vite's dev server serves only HTML files on disk, so the plugin serves the pages in the dev server itself. A
change in how Vite's dev server handles HTML can break that part.

(2026-12) The plugin now runs `entry-prerender.tsx` through Vite's own pipeline, because page markup imports CSS
Modules, and only Vite turns those into class names. The build first builds the renderer for Node with Vite's server
build, runs it, and then builds the browser code. This uses Vite's `buildApp` hook, which Vite still marks as
experimental.

### The dev server restarts after a page edit (2026-10)

`vite.config.ts` renders the pages, so Vite treats every file that the pages come from as part of its config. An edit to
one of them restarts the dev server, which takes about one second.

Rejected: loading the pages through Vite's module runner, which would give hot updates. It adds a moving part to save
one second.

(2026-12) The pages now load through Vite's module runner, because of CSS Modules. So an edit no longer restarts the dev
server. The plugin reloads the browser instead.

### The page head holds only what each page needs (2026-11)

Each `<head>` has the title, the description, the stylesheet and the script. These were removed until a need shows:

- The canonical link. Each page has one URL, so it adds nothing.
- Open Graph and `twitter:card` tags. Link previews use the title and the description where the preview service falls
  back to them. Add the tags again when a preview needs an image or looks wrong.
- `noindex` on the 404 page. An unknown path gets a 404 status, which search engines do not list. A direct request to
  `/404.html` gets status 200, but no page links to it.

### Shiki highlights the code, at build time only (2026-09)

Shiki uses the same grammars as VS Code, so it reads any TypeScript correctly. The hand-made tokenizer before it read
only the snippets in `projects.ts`. Shiki runs in the prerender step, so visitors download none of it. It uses only the
JavaScript regex engine and the TypeScript grammar, which keeps it synchronous. A small theme maps its token types to
CSS variables, so `source-viewer.module.css` still owns the colours.

## In the browser

### swup changes pages in place (2026-09)

A full page load on each click showed the tab's loading spinner. swup swaps the content instead. The real pages stay, so
link previews, refreshes and visits without JavaScript do not change.

A package, not a hand-made router, because the edge cases are many: Cmd-click, new tabs, a second click during a fetch,
a failed fetch, the scroll position, focus and screen-reader announcements.

Rejected, as of September 2026:

- Turbo: it replaces the whole `<body>` and shows cached pages by default.
- Barba: no release since August 2024.

The risk: two volunteers maintain swup. A pinned version keeps working, and only one file imports it, so it is easy to
remove. The cost: about 15 KB of compressed JavaScript with its four plugins, when it was added. Dependabot watches the
swup packages.

### Animations in sequence use the Web Animations API (2026-10)

The Work graph draws one stroke after another. `element.animate()` is built into the browser: its `finished` promise
resolves when the animation ends, even if the value does not change, and `cancel()` stops it. `animateStyle()` in
`lib/motion/` wraps it, so that a `CleanupScope` cancels it. The CSS transitions that it replaced needed a backup
timeout, because `transitionend` never fires when nothing changes. A single change, such as a fade, stays a CSS
transition.

Rejected in October 2026. Sizes are minified, with the compressed size in brackets. The browser test counts the minified
size.

- Motion's `motion/mini`, 10 KB (4 KB). It would leave about 2 KB under the test's 100 KB limit.
- The full Motion, 55 KB (20 KB), and GSAP, 71 KB (28 KB). Each would push the site past the limit.

### Fonts are self-hosted (2026-08)

`public/fonts/` holds one variable woff2 file for each font family, with every weight from 400 to 700. They replaced the
Google Fonts link, for four reasons:

- Browsers no longer share a cache between sites, so a font service gives no speed benefit.
- The fonts come over the connection that the browser already has, not from two more servers.
- No visitor's IP address goes to a third party.
- The old link never loaded the bold weight that the console uses, so the browser drew a fake bold.

The `@font-face` rules have no `unicode-range` (2026-11). With one file for each family, the browser downloads that file
either way, and it uses the next font in the list for any character that the file does not have. So the range added
nothing.

## Code structure

### Other folders are reached through `#` names (2026-11)

The `"imports"` field in `package.json` lists the public files. `tsc` and Vite reject any other name. Lint blocks `../`
paths, and `./folder/` paths from the files directly in `src/`, because they would bypass the list. The field is
standard Node, TypeScript and Vite behaviour, but using it as a list of public files is less common than using it as a
short alias.

(2026-12) `module-boundaries.test.ts` now rejects these paths, not lint. See "Modules nest, and a small test guards the
paths that `tsc` cannot see".

Rejected:

- Barrel files (`index.ts`): each import loads the whole folder, which Vite's performance guide advises against. A
  barrel for `pages/work-page/` would also put the build-time highlighter next to browser code.
- Fixed public file names, such as `prerender.tsx` and `browser.ts`: the names say who imports a file, not what it is.
- Names made from the folder name, such as `"#components/*"` for `./src/components/*/*.tsx`: the editor's "Add import"
  cannot write them. Look at this again if the list grows past about 60 lines.
- A leading `_` on private files: a new file is public unless someone marks it.
- An ESLint boundary plugin: oxlint runs ESLint plugins only as an alpha feature.

### Modules nest, and a small test guards the paths that `tsc` cannot see (2026-12)

Every folder is a module, and it shows outside code only what that code needs. A module under `components/` or `pages/`
shows its main file and its `mount-*` files, and takes its main file's name, such as
`components/site-footer/site-footer.tsx`. `lib/` and `content/` show every file, including their subfolders. The `#`
names in `package.json` list each top-level module's public files, and `tsc` rejects any other name.
`module-boundaries.test.ts` adds three checks: a relative import stays inside its top-level module, some folders must
not use some `#` names, and a `#` name has no `.` or `..` parts. Where a file goes, and privacy inside a module, are
written guidance.

Before this, regex rules in `.oxlintrc.json` matched the text of each import. They needed a ban on every `../`, so
folders had to stay flat. A rule for nested folders had to name the folders and fix their depth, and `./../../x` still
got past it. The config also needed a list of traps before anyone could edit it safely.

Rejected:

- `import/no-relative-parent-imports` alone: one line, but a smaller module could then never import from its parent, so
  two smaller modules could not share their parent's helpers. For example, `commit-row/` and its smaller module
  `source-viewer/` both need `commit-formatting.ts`.
- A full test that resolves every import and checks privacy at every depth: it needed about 270 lines with its own
  resolver, and it failed on harmless cases. The mistakes that it alone caught are cheap to fix in review.
- Fixed rules for when a group of files gets its own folder, such as "at least two kinds of files". They stand in for
  the real reason, which is that some of the group's files should stay private.
- An `index.ts` in each module: in a prototype, one `index.ts` that exported both a page and its mount function pulled
  the build-time highlighter into the browser bundle, from 87.6 KB to 434 KB.
- Renaming main files to the folder's name, such as `home.tsx` for `HomePage`: the file name would no longer match its
  component.
- dependency-cruiser: its release notes say that it supports TypeScript 7 only from version 7.1. Look at it again then.

### One rule for script hooks, not a hooks file for each component (2026-09)

A `hooks.ts` file for each component would hold the `data-*` names that its markup and mount code share, at the cost of
one more file for each component. One rule gives most of the same safety: script finds elements only through `data-*`
attributes, `script-hooks.test.ts` fails on a lookup by class, and `requireElement` throws when a hook is missing.

### The cascade is one ordered list, not `@layer` (2026-09)

`@layer` sets the cascade order, but it imports nothing. Every stylesheet would still need its `@import` in
`styles/index.css`, so `@layer` would only add a wrapper to every file.

(2026-12) The reason above is wrong: `@import "x.css" layer(pages);` sets the layer from `index.css` alone, with no
wrapper in the file. CSS Modules now load after `index.css`, in the order of their paths. Their class names are unique,
so their order matters only when two modules style the same element. Add `@layer` when that happens.

### A module's own styles are a CSS Module (2026-12)

A module keeps its styles in a `*.module.css` file that its component imports. Vite gives each class a unique name, so
no other module can use or override it, and the stylesheet goes with the module when it moves or is deleted. State that
script sets is a `data-*` attribute, so script never needs a class name. `strictClassNames` makes a typo in a class name
throw when the page renders, at build time and in the unit tests.

(2026-12) Every page and component moved to CSS Modules, except the Work page, which needs its own split into smaller
modules first. A CSS Module also renames animation names, so a shared keyframe name is written as `global(fade-in)`, and
`keyframes.test.ts` checks it.

(2026-12) The Work page moved too, after its split into `graph/`, `commit-row/` and `commit-row/source-viewer/`. Two
modules now style the same elements, which the note on `@layer` above names as the time to add it. Specificity is enough
for now. The commit row lights the graph's node through a class that it passes to `GraphRow`, and its rules for the node
keep `.root` in the selector, so they win whatever the order of the two files. On the row element, the two modules set
different properties. The flag that lets CSS hide what script animates in is now the `data-js` attribute, because a CSS
Module would rename a `js-enabled` class, and an attribute selector needs no `:global()`.

(2026-12) The shared terminal classes became components in `components/terminal-parts/`. The terminal's selection colour
became a token, and the console and Home each repeat a four-line `::selection` rule. An exported class lets one module's
CSS style another module's markup, so someone who reads that markup cannot see what styles it. So a class stays inside
its top-level module. The repeated rule is the cost, and the token keeps the colour in one place.

Rejected:

- `@scope`: class names stay global, so other files can still style a module's insides. A browser without `@scope` drops
  the whole block, which in 2026-12 would have left about 7% of visitors with an unstyled module.
- Prefixed global classes with a test that checks who styles what: it keeps one shared namespace, and a test enforces
  what the tool gives for free.
- vanilla-extract: styles written in TypeScript need a plugin in both build steps, and they are harder to read for
  someone new to TypeScript.
- Generated type files for each CSS Module: they need a build step before `tsc`. A typo already fails the render.

(2026-12) `strictClassNames`, a wrapper that threw on an unknown class name, is gone. It checked only markup that
renders, so a typo in a console command that no test runs would ship, and it could not find dead CSS. A test now
compares each module's classes with the `styles.x` uses in the files that import it, in both directions. It needs the
import to be named `styles`. Generated type files would catch the same typos and give editor autocomplete. But they
cannot find dead CSS, and they need a step after each class change. TypeScript 7.1 adds content mappers, and
`css-modules-content-mapper` uses them to type CSS Modules with no generated files. Look at it again when 7.1 is stable.

## Left out of the design (2026-08 and 2026-09)

The original design had more than the site uses. These parts are left out on purpose:

- **Personal's "session" mode,** which replays its text as a shell transcript. Home, Work and the console are the
  machine talking. Personal is the one place where the person speaks.
- **Three of the four footer styles.** The design had already chosen the hairline footer.
- **Four other colour themes.** Nothing on the site could select them. Each colour is defined once in
  `design-tokens.css`.
- **A scrollbar that fades while you scroll.** It animates `scrollbar-color` every frame, which is not documented, and
  macOS overlay scrollbars already fade.

## Toolchain

- **Node 24 (2026-08).** `.nvmrc` pins it, and CI reads that file. The `engines` field, `>=20.19`, is the lowest version
  that the dependencies need, not a target.
- **TypeScript 7 (2026-08),** the native compiler. It only checks types. Vite and Vitest remove types with their own
  tools.
- **oxfmt** changes two defaults. `printWidth` is 120 (2026-10), because wide screens are the norm here. `proseWrap` is
  `"always"` (2026-11), so it wraps Markdown text too. Without it, long lines kept slipping into the docs.
- **oxlint (2026-08)** reports `correctness`, `suspicious` and `perf` rules as errors. By default, it reports only
  `correctness`, and only as warnings, so a forgotten `debugger` would pass CI. `plugins` names all four plugins
  (2026-11), because the list replaces oxlint's defaults instead of adding to them. `import/no-unassigned-import` stops
  script from importing CSS. The comment at the stylesheet link in `src/html-document.tsx` says why. `import/no-cycle`
  uses its default (2026-12), which ignores a cycle made only of `import type` lines, because those lines disappear when
  the code runs.

Two loops suppress `no-await-in-loop`, in `type-into-element.ts` and `mount-graph.ts`. Each loop is serial on purpose,
and the reason is on the line. Change the code before you add a third suppression.

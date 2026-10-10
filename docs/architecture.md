# Architecture

How the site is built. For why a choice was made, see
[decisions.md](decisions.md).

---

## Pages

Each page is a real HTML file in the build:

```
dist/index.html            Home, at /
dist/work/index.html       Work, at /work/
dist/personal/index.html   Personal, at /personal/
dist/404.html              served by GitHub Pages for any unknown path
```

The repository has no HTML files. The build makes them. Each file names its page
with `<html data-page="…">`, and `main.ts` reads it to add the page's behaviour.

[`src/content/page-metadata.ts`](../src/content/page-metadata.ts) is the list of pages. Each entry has a
route, a path, a label, a title and a description. These come from that list:

- the navigation, the footers and the Home menu;
- the console's page commands and its `help`;
- each page's `<title>`, description, canonical URL and share tags;
- the HTML files that the build makes.

---

## The prerender step

Script does not draw the page content. The build puts it into the HTML first.

When Vite loads `vite.config.ts`, the config calls `prerenderPages` from
[`src/prerender-pages.tsx`](../src/prerender-pages.tsx). It returns every
page's whole HTML, by its file path: one for each entry in `page-metadata.ts`,
plus `404.html`. The config passes the files to
[`vite-plugins/prerender-pages-plugin.ts`](../vite-plugins/prerender-pages-plugin.ts).

The plugin gives that HTML to the build as if it were a file on disk. Vite's dev
server serves only HTML files that are on disk, so the plugin also serves the
pages itself in dev. Dev and build use the same HTML.

The result:

- The site is readable with JavaScript off.
- Crawlers and link previews get real text.
- Reduced motion only means "skip the animation". There is no second render path.

---

## Four conventions

Preact renders the HTML, but no UI framework runs the pages. These four rules do
the rest.

### 1. Components are pure, `mount-*` touches the DOM

```
work-page.tsx         a component: data in, markup out. No DOM, no state.
mount-work-page.ts    adds behaviour to markup that already exists.
```

`vitest run` and `vite build` both render every component in Node. So a DOM call
in a component fails CI.

A few components also render in the browser. The Home intro and the console
replies pass them to `appendElement` in
[`lib/dom-rendering.ts`](../src/lib/dom-rendering.ts), which renders them with
Preact and appends the result.

`commit-formatting.ts` and `graph-geometry.ts` are not components. Components
and mount code both use them, so they must stay free of the DOM too.

`typescript-highlighter.tsx` runs only at build time. It uses Shiki, which must
never reach the browser. A browser test fails if the shipped JavaScript contains
Shiki or Preact's string renderer, or grows past 100 KB.

### 2. A `CleanupScope` owns every timer and listener

A [`CleanupScope`](../src/lib/cleanup-scope.ts) holds the timers, intervals,
listeners and observers that a piece of behaviour creates. `dispose()` releases
all of them. It also stops callbacks that fire after that.

`scope.delay()` never resolves on a disposed scope. So an `async` sequence stops
at its next `await`, with no check after each step. For example, a click during
the Work graph's draw disposes the draw's scope, and the draw stops.

### 3. Classes are for CSS, `data-*` attributes are for script

Script finds elements only through `data-*` attributes. So you can rename a class
for styling and no behaviour breaks.
[`src/script-hooks.test.ts`](../src/script-hooks.test.ts) fails if a script finds
or tests an element by class.

### 4. `src/styles/index.css` is the cascade, in order

Every stylesheet is `@import`ed from this one file, in cascade order. To find out
which rule wins, read down one list. A test fails if a stylesheet on disk is
missing from the list, or if the list names a file that does not exist.

---

## Page changes in place

[swup](https://swup.js.org) changes pages without a page load. On a click, it
fetches the next page and replaces the navigation and `<main>`. Its plugins
update the `<head>` and `<html data-page>`, announce the new page to screen
readers, reset the focus as a page load would, restore the scroll position, and
fetch pages when the visitor points at a link.

- Only [`mount-page-transitions.ts`](../src/mount-page-transitions.ts)
  imports swup. Delete it and its call in `main.ts`, and every page change is a
  normal page load again.
- Script starts a page change with `navigateTo()` from
  [`lib/navigate-to.ts`](../src/lib/navigate-to.ts). swup takes it over when it
  runs.
- Each page mount returns a cleanup function. `main.ts` calls it before swup
  replaces the page, and mounts the new page after.
- The console is outside the replaced markup, so it stays open and keeps its
  transcript.

Links opened in a new tab, a refresh, and visits without JavaScript still load
real pages.

---

## State across page loads

A refresh or a new tab is a real page load. Two things must survive it, so they
are kept in `sessionStorage` through
[`lib/session-store.ts`](../src/lib/session-store.ts):

- **Work.** The graph draws once in each session. A return visit shows it
  finished, and the commit that was open is open again.
- **The console.** The page keeps the command history, not the HTML. A new page
  runs the history again, with a context that has no side effects. So the
  transcript comes back, but no command navigates or opens a tab a second time.

If storage is full or blocked, nothing is kept and the pages still work.

---

## Layout

```
vite-plugins/   the prerender Vite plugin. Runs in Node, never ships.
src/
  main.ts                   the browser entry: mounts the components, then the current page
  prerender-pages.tsx       every page's whole HTML, by its file path
  mount-page-transitions.ts the in-place page changes, with swup
  lib/          DOM helpers, CleanupScope, session store, navigate-to, and
                motion/. Knows nothing about this site.
  content/      the site's text and data, including the page list
  components/   pieces of UI that the site reuses: navigation, footer,
                console, scroll ring
  pages/        one folder per page: home/, work/, personal/, not-found/
  styles/       tokens, reset, keyframes, layout, and the cascade list
tests/e2e/      Playwright tests, run against the production build
```

**Imports go one way:** `lib` → `content` → `components` → `pages` → the files
at the top of `src/`. `.oxlintrc.json` enforces this:

- `lib/` imports nothing else from `src/`.
- `content/` imports nothing outside `content/`.
- A component imports no page, and a page imports no other page.
- Components and pages import none of the files at the top of `src/`.
- Only `main.ts` imports `mount-*` modules.
- `vite-plugins/` imports nothing from `src/`. `vite.config.ts` passes in what a
  plugin needs.

`import/no-cycle` rejects any cycle, including one made of type imports.

Components compose freely. For example, Work and Personal both use `SiteFooter`.

---

## Adding a page

1. Add an entry to `pageMetadata` in `src/content/page-metadata.ts`.
2. Add the page's component to `pageComponents` in `src/prerender-pages.tsx`.
3. Add a line to `homeMenuDescriptions` in `src/content/home-page-content.ts`.
4. If the page has behaviour, add it to `pageMounters` in `src/main.ts`.
5. Run `pnpm check`.

**Note:** You cannot skip steps 2 or 3. The compiler rejects a missing component
or menu line.

---

## Behaviour that looks like detail but is not

**The git graph draws at one constant speed** (0.46 px/ms). The corner is timed by
its own arc length, so the bend moves at the same speed as a straight line. Each
row starts when the animation of the stroke above it finishes, not after a sum of
durations. A sum either runs ahead of the stroke or needs padding that shows as a
pause. In a hidden tab the browser pauses the draw, and it continues when the tab
is shown.

**Command output appears all at once**, not line by line. A real shell returns its
output in one step.

**Opening a commit holds the clicked row still.** When you switch commits, the old
body closes at once. When you close a commit, it shrinks over time. If a lot of
height goes in one step, the browser clamps the scroll position, and the old
position cannot come back. See
[`commit-row-expansion.ts`](../src/pages/work/commit-row-expansion.ts).

**Home plays its intro on each visit.** Work draws its graph once in each session.

**Reduced motion stops movement, but keeps one-time fades.** Scripts skip to the
end state. In CSS, each component file stops its own movement in a
`prefers-reduced-motion` block. A shared rule in an earlier file would lose to the
component files. The `rise-in` keyframes become a fade.
[`reduced-motion.spec.ts`](../tests/e2e/reduced-motion.spec.ts) fails if anything
moves or repeats forever with reduced motion on.

---

## Deployment

This is a GitHub Pages **user site** at the domain root, so Vite's default
`base` of `/` is correct.

- GitHub Pages serves `/work/` from `dist/work/index.html`.
- It serves `404.html` for any path that does not exist.
- Old links such as `/#work` load Home, and an inline script in Home's `<head>`
  sends them to `/work/`.

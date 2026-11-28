# Architecture

How the site works. For why each choice was made, see [decisions.md](decisions.md).

## The big picture

The site is two programs:

- **At build time,** [`src/entry-prerender.tsx`](../src/entry-prerender.tsx) runs in Node. It renders each page's Preact
  components into a complete HTML file. Code comments call this the prerendered HTML.
- **In the browser,** [`src/entry-browser.ts`](../src/entry-browser.ts) adds behaviour to that HTML: the animations, the
  console and the page changes in place.

The page content comes from the build, not from script. Script only animates it and adds the console's replies. So the
site reads fine with JavaScript off, link previews get real text, and reduced motion only means "skip the animation".

The build writes one HTML file for each page. The repository has no HTML files.

```
dist/index.html            Home, at /
dist/work/index.html       Work, at /work/
dist/personal/index.html   Personal, at /personal/
dist/404.html              served by GitHub Pages for any unknown path
```

[`src/content/page-metadata.ts`](../src/content/page-metadata.ts) is the list of pages. A page's URL follows from its
id: `work` is at `/work/`, and Home is at `/`. The navigation, the Home menu, the console's commands, each page's
`<title>` and the HTML files all come from this list.

How the HTML reaches Vite: `vite.config.ts` calls `prerenderPages()`, and
[`vite-plugins/generated-html-plugin.ts`](../vite-plugins/generated-html-plugin.ts) gives the files to the build and
serves them in the dev server. [`src/html-document.tsx`](../src/html-document.tsx) takes the place of the `index.html`
that a plain Vite project has: it writes each page's `<head>`, links the stylesheet and loads `entry-browser.ts`. Each
page names itself with `<html data-page-id="…">`, and `entry-browser.ts` reads it to start that page's behaviour.

## Where things are

```
src/
  entry-prerender.tsx         build time: every page's HTML
  html-document.tsx           build time: the <html>, <head> and <body> of every page
  entry-browser.ts            browser: starts the shared behaviour, then the current page's
  mount-page-transitions.ts   browser: the page changes in place, with swup
  lib/          general helpers: DOM, CleanupScope, session store, motion. Knows nothing about this site.
  content/      the site's text and data
  components/   UI that every page shares: site layout, navigation, footer, console, scroll ring
  pages/        one folder per page: home/, work/, personal/, not-found/
  styles/       tokens, reset, fonts, keyframes, shared pieces, and index.css, the list of all stylesheets
vite-plugins/   the Vite plugin that serves and builds the generated HTML
tests/e2e/      browser tests, run against the production build
```

**To change the text,** edit `src/content/`:

| File                       | Holds                                                 |
| -------------------------- | ----------------------------------------------------- |
| `page-metadata.ts`         | each page's id, link label, `<title>` and description |
| `site-identity.ts`         | the name, role, location, links and email             |
| `home-page-content.ts`     | Home's intro and its menu descriptions                |
| `work-page-content.ts`     | Work's headline and intro                             |
| `projects.ts`              | the projects that Work shows as commits               |
| `personal-page-content.ts` | Personal's text                                       |

The dev server restarts after an edit to any file that the pages come from: content, components and pages.
`vite.config.ts` renders the pages, so Vite treats those files as part of its config.

## Four conventions

Preact renders the HTML, but no UI framework runs the pages. These four rules do that job.

**1. Components are pure, `mount-*` files touch the DOM.** `work-page.tsx` is a component: data in, markup out, with no
DOM and no state. `mount-work-page.ts` adds behaviour to markup that already exists. The unit tests and the build render
every component in Node, so a DOM call in a component fails. A few components also render in the browser, through
`appendElement` in [`lib/dom-rendering.ts`](../src/lib/dom-rendering.ts): the Home intro and the console replies.

**2. A `CleanupScope` owns every timer and listener.** A [`CleanupScope`](../src/lib/cleanup-scope.ts) holds what a
piece of behaviour starts: timers, listeners and observers. `dispose()` stops all of them. `scope.delay()` never
resolves on a disposed scope, so an `async` sequence stops at its next `await`, with no check after each step.

**3. Classes are for CSS, `data-*` attributes are for script.** Script finds elements only through `data-*` attributes,
so a class can change for styling without breaking behaviour.

**4. `src/styles/index.css` lists every stylesheet, in cascade order.** To see which rule wins, read down one list.

## Imports between folders

The `"imports"` field in `package.json` gives each public file a name that starts with `#`. A file in `src/` reaches
another folder only through these names. Inside its own folder, it uses `./`.

```ts
import { SiteFooter } from "#components/footer/site-footer";
import { CleanupScope } from "#lib/cleanup-scope";
import { formatMetricValue } from "./commit-formatting";
```

The public files are every `.ts` file in `lib/` and `content/`, and in each component or page folder, its main file and
its `mount-*` file. The other files in a folder are its own helpers.

When an import fails:

- **`Cannot find module '#…'` from `tsc`, or `Missing "#…" specifier` from Vite:** the file has no line in `"imports"`.
  Copy a line there and change both paths. `#lib/…` and `#content/…` names come from one wildcard line each, which
  matches only `.ts` files, so for those, check the path instead.
- **`no-relative-parent-imports` from lint:** the import uses `../`. Use the file's `#` name.
- **Another `no-restricted-imports` message:** one folder may not use the other. The message says what to do.

`.oxlintrc.json` holds the folder rules. In short: `lib/` imports nothing from the site's folders, `content/` imports
nothing outside itself, only the files directly in `src/` put pages together and start `mount-*` files, and
`vite-plugins/` imports nothing from `src/`. Because `../` is not allowed, keep component and page folders flat.

No check sees `import.meta.glob`, `import()` with a template string, `new URL(…)` or CSS `@import`, so imports written
these ways can break the folder rules unnoticed.

**Before you edit `.oxlintrc.json`,** know these traps. None of them gives a warning:

- When several `overrides` blocks match a file, only the last block's `no-restricted-imports` applies, and it replaces
  the top-level one. So a pattern for several folders must be in each folder's block.
- Each `regex` is a JSON string, so every backslash is doubled: `"\\."` means a real dot.
- Use `regex`, not `group`. In `group`, `*` stops at `/`, so `#pages/*` misses `#pages/home/home-page`.
- oxlint ignores a regex that it cannot parse, such as one with a lookahead.
- A folder in `src/` with no block, such as `styles/`, gets only the top-level checks.

After a change, add a bad import on purpose and check that lint reports it.

## Page changes and state

[swup](https://swup.js.org) changes pages without a page load. It fetches the next page, replaces the navigation and
`<main>`, and updates the `<head>`. Its plugins announce the new page to screen readers, reset the focus, restore the
scroll position, and fetch a page early when the visitor points at its link.

- Only [`mount-page-transitions.ts`](../src/mount-page-transitions.ts) imports swup. Without it, every page change is a
  normal page load.
- Each page's mount function returns a cleanup function. `entry-browser.ts` calls it before swup replaces the page.
- The console sits outside the replaced markup, so it stays open and keeps its transcript.

A refresh or a new tab is still a real page load. [`lib/session-store.ts`](../src/lib/session-store.ts) keeps two things
in `sessionStorage` across it:

- **Work:** the graph draws once in each session, and the commit that was open opens again.
- **The console:** the command history. A new page replays it with no side effects, so no command navigates twice.
- **Home:** nothing. Its intro plays on every visit.

If storage is full or blocked, nothing is kept and the pages still work.

## Motion

Reduced motion stops movement but keeps one-time fades. Scripts skip to the final state. In CSS, each component's file
stops its own movement in a `prefers-reduced-motion` block, because a shared rule in an earlier file would lose to the
component files.

## Tests

- **`pnpm test`** runs Vitest in Node:
  - the unit tests, next to the files that they test;
  - the HTML of every page (`entry-prerender.test.ts`, `prerendered-output.test.tsx`);
  - no script finds an element by class (`script-hooks.test.ts`);
  - `index.css` lists every stylesheet (`styles/cascade.test.ts`).
- **`pnpm test:e2e`** runs Playwright in a real browser: keyboard, focus, page changes and reduced motion. It also fails
  if the shipped JavaScript holds build-time code or is larger than 100 KB before compression.

The browser tests run against the production build, with reduced motion on unless a test turns it off. `pnpm check` runs
everything, as CI does.

## Comments

- `/** … */` documents the declaration below it: what it is, or how to use it. The editor shows it on hover. Use it on
  exports, props fields, and constants whose meaning matters where they are used.
- `//` explains why the code below works the way it does.
- A note about the whole file is a `//` at the top. Inside JSX, use `{/* … */}`.

## Adding a page

1. Add an entry to `pageMetadata` in `src/content/page-metadata.ts`.
2. Create `src/pages/<id>/<id>-page.tsx`, and add it to `"imports"` in `package.json`. If the page has behaviour, also
   create and add `mount-<id>-page.ts`.
3. Add the component to `pageComponents` in `src/entry-prerender.tsx`.
4. Add a line to `homeMenuDescriptions` in `src/content/home-page-content.ts`.
5. If the page has behaviour, add it to `pageMounters` in `src/entry-browser.ts`.
6. If the page has its own CSS, add an `@import` line to `src/styles/index.css`.
7. Run `pnpm check`. It fails if you skip steps 2, 3, 4 or 6.

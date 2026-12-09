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
id: `work` is at `/work/`, and Home is at `/`. The site navigation, the Home terminal menu, the console's route
commands, each page's `<title>` and the HTML files all come from this list.

How the HTML reaches Vite: [`vite-plugins/generated-html-plugin.ts`](../vite-plugins/generated-html-plugin.ts) runs
`prerenderPages()` through Vite's own pipeline, so page markup can import CSS Modules. In the build, it first builds the
renderer for Node, runs it, and then builds the browser code with each page as an input. In the dev server, it renders
each page on request. [`src/html-document.tsx`](../src/html-document.tsx) takes the place of the `index.html` that a
plain Vite project has: it writes each page's `<head>`, links the stylesheets and loads `entry-browser.ts`. Each page
names itself with `<html data-page-id="…">`, and `entry-browser.ts` reads it to start that page's behaviour.

## Where things are

```
src/
  entry-prerender.tsx         build time: every page's HTML
  html-document.tsx           build time: the <html>, <head> and <body> of every page
  entry-browser.ts            browser: starts the shared behaviour, then the current page's
  mount-page-transitions.ts   browser: the page changes in place, with swup
  lib/          general helpers: DOM, CleanupScope, session store, motion. Knows nothing about this site.
  content/      text and data shared across the site
  components/   UI that every page shares: site layout, navigation, footer, console, scroll ring, terminal parts
  pages/        one folder per page: home-page/, work-page/, personal-page/, not-found-page/
  styles/       tokens, reset, fonts, keyframes, site columns, and index.css, the list of all stylesheets
vite-plugins/   Vite plugin for generated HTML
tests/e2e/      browser tests, run against the production build
```

**To change a page's text,** start in its folder. For Home, edit the greeting in
[`intro-output.tsx`](../src/pages/home-page/home-terminal-panel/intro-output/intro-output.tsx) and the shell commands in
[`home-terminal-panel.tsx`](../src/pages/home-page/home-terminal-panel/home-terminal-panel.tsx). The following files in
`src/content/` hold shared text and data.

| File                       | Holds                                                 |
| -------------------------- | ----------------------------------------------------- |
| `page-metadata.ts`         | each page's id, link label, `<title>` and description |
| `site-identity.ts`         | the name, role, location, links and email             |
| `work-page-content.ts`     | Work's headline and intro                             |
| `projects.ts`              | the projects that Work shows as commits               |
| `personal-page-content.ts` | Personal's text                                       |

After an edit to a file that only the pages use, such as a page's markup, the dev server reloads the browser.

## Conventions

Preact renders the HTML, but no UI framework runs the pages. These rules do that job.

**1. Components are pure. Browser behaviour starts in `mount-*` files.** `work-page.tsx` renders markup from data.
`mount-work-page.ts` adds behaviour to markup that already exists. Mount functions can use private helpers for DOM work.
The unit tests and the build render every component in Node, so a DOM call in a component fails. A few components also
render in the browser, through `appendElement` in [`lib/dom-rendering.ts`](../src/lib/dom-rendering.ts): the blinking
carets in the Home terminal and the console replies.

**2. A `CleanupScope` owns every timer and listener.** A [`CleanupScope`](../src/lib/cleanup-scope.ts) holds what a
piece of behaviour starts: timers, listeners and observers. `dispose()` stops all of them. `scope.delay()` never
resolves on a disposed scope, so an `async` sequence stops at its next `await`, with no check after each step.

**3. Classes are for CSS, `data-*` attributes are for script.** Script finds elements only through `data-*` attributes,
so a class can change for styling without breaking behaviour. State that script sets, such as a selected menu option, is
a `data-*` attribute too, such as `data-selected`, and CSS styles it with `[data-selected]`. An inline script sets
`data-js` on `<html>` during parsing so CSS can hide what the browser bundle will animate.

**4. `src/styles/index.css` lists every shared stylesheet, in cascade order.** To see which rule wins, read down one
list. CSS Modules load after this list, in the order of their paths. Their class names are unique, so their order rarely
matters.

**5. A module's own styles are a CSS Module.** A file named `*.module.css` sits next to its component, and the component
imports it. Vite gives each class a unique name, so no other module can use or override it by accident. Import it as
`styles` and read each class as `styles.name`, so name each class in camelCase.
[`css-module-classes.test.ts`](../src/css-module-classes.test.ts) checks two things: each `styles.name` names a class in
the CSS Module, and each class has a use. A typo or an unused class makes the test fail. Every page links every CSS
Module, which [`css-modules.spec.ts`](../tests/e2e/css-modules.spec.ts) checks. A CSS Module renames the animation names
in it, so write a shared keyframe name as `global(fade-in)`. [`keyframes.test.ts`](../src/styles/keyframes.test.ts)
checks this. A keyframe that only one module uses belongs in its CSS Module, as the caret's blink does.

**6. Share markup through a component, and a value through a token.** A class stays inside its top-level module. The
terminal's `PromptSymbol` and `Caret` are components in `components/terminal-parts/`, and the terminal's selection
colour is the `--terminal-selection` token, which the console and Home each use in their own rule. Inside one top-level
module, a class may pass between its smaller modules: `CommitRow` passes its class to the graph's node, because both are
in `work-page/`. The only classes that every module shares are the layout classes in `styles/`, such as `site-column`,
which can wrap any markup.

## Modules and imports

Every folder is a **module**: a group of files with one purpose, which shows outside code only what that code needs. In
JavaScript, each file is also a module. In these docs, "module" means a folder, and "file" means one file.

What a module shows depends on its kind:

- A module under `components/` or `pages/` shows its main file, which has the same name as the folder, such as
  `pages/work-page/work-page.tsx`. It also shows any `mount-*` file. Its other files are its own helpers.
- `lib/` and `content/` show every file, including their subfolders, because outside code uses each small tool or data
  set on its own.
- `components/` and `pages/` only group modules. Every module in them is public to the site.
- `styles/` shows `index.css`, which lists every shared stylesheet, also the ones inside other modules. A CSS Module is
  not in it, because its component imports it.
- `src/` itself is the site. The files directly in it put the pages together.

A **top-level module** is `lib/`, `content/`, `styles/`, or one folder in `components/` or `pages/`. The files directly
in `src/` form one more, and `vite-plugins/` is one outside `src/`.

A module can hold smaller modules in its own folders. A smaller module's main file and `mount-*` files are public only
inside its parent: the parent and the other smaller modules there can use them, and the rest of the site cannot.

For example, the Home page contains the terminal panel, and the panel contains the navigation menu.

```text
home-page/
  home-page.tsx                          public to the site
  home-page.module.css                   private to home-page/
  mount-home-page.ts                     public to the site
  home-terminal-panel/
    home-terminal-panel.tsx              public inside home-page/
    home-terminal-panel.module.css       private to home-terminal-panel/
    mount-home-terminal-panel.ts         public inside home-page/
    transcript-playback.tsx              private to home-terminal-panel/
    command-line/
      command-line.tsx                   public inside home-terminal-panel/
      command-line.module.css            private to command-line/
    intro-output/
      intro-output.tsx                   public inside home-terminal-panel/
      intro-output.module.css            private to intro-output/
    navigation-menu/
      navigation-menu.tsx                public inside home-terminal-panel/
      mount-navigation-menu.ts           public inside home-terminal-panel/
      navigation-menu.module.css         private to navigation-menu/
```

Only the page and its mount function have `#` names in `package.json`. `HomePage` positions `HomeTerminalPanel`. Its
browser entry point, `mountHomePage`, mounts the panel and handles cleanup when the visitor leaves. The panel starts its
clock, dims its frame when the window loses focus or the tab becomes hidden, and coordinates transcript playback.

**Where a file goes** is a judgement, so no check enforces it:

- Put each file in the deepest folder that holds everything that uses it.
- Give a group of files its own folder when they serve one purpose and the rest of the code needs only one or two of
  them. A single file never needs its own folder.
- A boundary is in the wrong place when outside code keeps needing a module's helpers, when ordinary changes keep
  touching two sibling modules, or when the module's purpose needs an "and" to describe it.

**How to import.** The `"imports"` field in `package.json` gives a name that starts with `#` to each file that a
top-level module shows. Use a `#` name to reach another top-level module, `./` inside a folder, and `../` to go up
inside your own top-level module. Inside `lib/` and `content/`, a `#` name for a file of the same module also works.

```ts
// Another top-level module, through its # name:
import { SiteFooter } from "#components/site-footer/site-footer";
// A file in the same folder:
import { formatMetricValue } from "./commit-formatting";
// A file in the parent folder, from the smaller module pages/work-page/commit-row/source-viewer/:
import { formatLineCount } from "../commit-formatting";
```

**What is checked.** `tsc` rejects a `#` name that `package.json` does not list, so the rest of the site reaches only
the files that each top-level module shows. [`module-boundaries.test.ts`](../src/module-boundaries.test.ts) checks what
`tsc` cannot see, and the pre-commit hook runs it:

- A relative import stays inside its own top-level module. Anything further needs a `#` name.
- `lib/` uses no `#` names from the site. `content/` and `vite-plugins/` use no `#` names. Pages and components cannot
  use a `#` import for a page or a `mount-*` file.
- A `#` name has no `.` or `..` parts. Without this rule, the `#lib/*` and `#content/*` wildcards could reach any file.

Nothing checks which files a parent takes from its smaller modules, or that each folder under `components/` and `pages/`
has its main file. Review keeps those. Lint also rejects import cycles, imports with no names (such as an import of a
CSS file), and types imported without `type`.

When an import fails:

- **`Cannot find module '#…'` from `tsc`, or `Missing "#…" specifier` from Vite:** the file has no line in `"imports"`.
  Copy a line there and change both paths. `#lib/…` and `#content/…` names come from one wildcard line each, which
  matches only `.ts` files, so for those, check the path instead.
- **`module-boundaries.test.ts` fails:** the message names the import, the rule and what to do instead.
- **`no-cycle` from lint:** two files import each other, directly or through others. Move the part that both need into a
  third file. The rule ignores a cycle made only of `import type` lines, because those lines disappear when the code
  runs.

No check sees `import.meta.glob`, `import()` with a template string, `new URL(…)` or CSS `@import`, so imports written
these ways can break the module rules unnoticed.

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
- **Home:** nothing. A fresh visit can replay the Home terminal transcript.

If storage is full or blocked, nothing is kept and the pages still work.

## Motion

Reduced motion stops movement but keeps one-time fades. Scripts skip to the final state. In CSS, each component's file
stops its own movement in a `prefers-reduced-motion` block, because a shared rule in an earlier file would lose to the
component files.

### Home terminal playback

The Home HTML contains both commands, the greeting and the menu links. With JavaScript disabled or reduced motion
enabled when Home opens, the finished transcript is visible immediately.

With motion allowed and JavaScript enabled, CSS shows only the first `❯` for up to 420 ms. If the typing script starts
during that pause, it adds the caret and waits out the remaining time before typing the first character of `whoami`. The
greeting, second command and menu keep their space until playback reveals them.

If the pause ends first, CSS shows the full transcript and the links work immediately. A late script enables the menu
shortcuts without replaying the transcript or moving focus. The menu shows its arrow-key hint once the shortcuts are
ready.

## Tests

- **`pnpm test`** runs Vitest in Node:
  - the unit tests, next to the files that they test;
  - the HTML of every page (`entry-prerender.test.ts`, `prerendered-output.test.tsx`);
  - every import follows the module rules (`module-boundaries.test.ts`);
  - each CSS Module class is used, and each use names a real class (`css-module-classes.test.ts`);
  - no script finds an element by class (`script-hooks.test.ts`);
  - `index.css` lists every shared stylesheet, and no CSS Module (`styles/cascade.test.ts`).
- **`pnpm test:e2e`** runs Playwright in a real browser: keyboard, focus, page changes and reduced motion. It also fails
  if the shipped JavaScript holds build-time code or is larger than 100 KB before compression. It also checks that every
  CSS Module class on a page has a rule in the page's CSS.

The browser tests run against the production build, with reduced motion on unless a test turns it off. `pnpm check` runs
everything, as CI does.

## Comments

- `/** … */` documents the declaration below it: what it is, or how to use it. The editor shows it on hover. Use it on
  exports, props fields, and constants whose meaning matters where they are used.
- `//` explains why the code below works the way it does.
- A note about the whole file is a `//` at the top. Inside JSX, use `{/* … */}`.

## Adding a page

1. Add an entry to `pageMetadata` in `src/content/page-metadata.ts`.
2. Create `src/pages/<id>-page/<id>-page.tsx`, and add it to `"imports"` in `package.json`. If the page has behaviour,
   also create and add `mount-<id>-page.ts`.
3. Add the component to `pageComponents` in `src/entry-prerender.tsx`.
4. Add a line to `menuDescriptions` in
   [the Home terminal menu](../src/pages/home-page/home-terminal-panel/navigation-menu/navigation-menu.tsx).
5. If the page has behaviour, add it to `pageMounters` in `src/entry-browser.ts`.
6. Put the page's own styles in `<id>-page.module.css` next to the page, and import it as `styles`. Add an `@import`
   line to `src/styles/index.css` only for a shared stylesheet.
7. Run `pnpm check`. It fails if you skip step 2, 3 or 4, or the `@import` of a shared stylesheet.

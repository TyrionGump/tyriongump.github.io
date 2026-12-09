# Pages and rendering

## Page URLs

Each route has its own HTML document. When someone shares `/work/`, GitHub Pages can serve the project list, title and
description directly from `work/index.html`. Visitors can follow that link with JavaScript disabled, and a service
generating a link preview can read the page's metadata from the response. The same URL works when
[swup handles the navigation](browser-and-design.md#page-transitions).

## TSX and browser behaviour

Preact lets the site use the same TSX components wherever it needs HTML. TypeScript checks tags, attributes and
component props, and Preact escapes text values by default. The build renders the page content ahead of time. The
console can also render a reply from a component when a visitor enters a command.

The Home typewriter and the Work graph operate on elements already on screen. Typing depends on timers, and each graph
stroke starts when the previous animation finishes. A mount function can coordinate those events and cancel pending work
when the visitor leaves. The [coding conventions](../conventions.md#rendering-and-browser-behaviour) describe how
components and mount functions work together.

## Generated HTML

Generating documents from the route list and shared layout keeps the navigation and page metadata consistent without
maintaining a separate HTML template for each route. Page components import CSS Modules, so the renderer needs the class
names that Vite puts in the finished stylesheets. Running the renderer through Vite keeps those names in sync.

The [project’s Vite plugin](../../vite-plugins/generated-html-plugin.ts) relies on Vite’s experimental `buildApp` hook
to build the renderer first. When upgrading Vite, run `pnpm build` to verify that the generated documents still reach
the browser build.

## Syntax highlighting

The Work page's TypeScript snippets are known at build time. Shiki can mark up their tokens once, so visitors see
highlighted code without downloading a highlighter.

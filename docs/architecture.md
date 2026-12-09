# How the site works

A visitor who opens `/work/` receives an HTML page that already contains the project history. JavaScript animates the
graph, enables the console, and lets visitors follow links without a full page load.

## From a route to an HTML file

[Page metadata](../src/content/page-metadata.ts) gives each route an ID, a navigation label, a title, and a description.
Home lives at `/`. Other routes take their path from their ID, so `work` becomes `/work/`. The navigation, the Home
terminal menu, and the console's route commands all follow this list. The 404 page has its own metadata and stays out of
the navigation.

During a production build, [the prerender entry point](../src/entry-prerender.tsx) runs in Node. It looks up each
route's Preact component and renders it inside the [shared layout](../src/components/site-layout/site-layout.tsx) and
[HTML document](../src/html-document.tsx). The result for Work is `dist/work/index.html`. Home becomes
`dist/index.html`, and GitHub Pages can serve `dist/404.html` for an unknown path. Each document links the stylesheets,
loads the browser script, and identifies its page with `data-page-id` on the `<html>` element.

The [Vite plugin](../vite-plugins/generated-html-plugin.ts) builds the renderer with Vite so the components can import
CSS Modules. It runs the renderer and passes the generated HTML to the browser build. During development the plugin
renders HTML on request. When a file used only by the renderer changes, the plugin reloads the browser so the edit
appears.

## What starts in the browser

[The browser entry point](../src/entry-browser.ts) starts the console and scroll progress ring once. It reads the page
ID and, for pages that have interactive behaviour, calls a mount function. To mount a page is to attach behaviour to the
HTML already on screen. Mounting Work, for example, connects the graph and its expandable project rows. Each page mount
returns a function that cleans up its timers, listeners, and other work when the visitor leaves.

Home's HTML contains the finished terminal transcript and menu links. Visitors see them immediately with JavaScript
disabled or reduced motion enabled. Otherwise, CSS pauses briefly to let the typing animation start. If the script
arrives late, the transcript stays visible and the links remain usable. The
[Home transcript tests](../tests/e2e/home-terminal-transcript.spec.ts) exercise this fallback.

## What survives a page change

[The page transition code](../src/mount-page-transitions.ts) uses swup to fetch the destination's HTML. Before swup
replaces the navigation and `<main>`, the browser entry point unmounts the old page. Once the new head and page ID are
in place, it mounts the destination page. The console sits outside the replaced elements, so its transcript survives the
transition. The swup plugins handle scroll position, keyboard focus, screen-reader announcements, and preloading links.
With JavaScript disabled, the same links load the destination document normally.

A refresh starts the browser code again. Work uses [session storage](../src/lib/session-store.ts) to restore the open
project and skip the entrance animation if it has already started in this tab. The console uses it to rebuild command
history without repeating side effects such as navigation. Home keeps no playback history. If storage is unavailable,
the pages still work.

To follow this flow in a change of your own, see [Add a page](changing-the-site.md#add-a-page). For the reasons behind
this design, see the decisions on [rendering](decisions/rendering.md) and
[page transitions](decisions/browser-and-design.md#page-transitions).

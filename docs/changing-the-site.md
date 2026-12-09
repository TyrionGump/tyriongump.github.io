# Changing the site

For local setup, see the [README](../README.md). Run `pnpm dev` to preview your edits.

## Edit site content

- **Name, role, location, availability and contact details** are in [site-identity.ts](../src/content/site-identity.ts).
- **Page titles, descriptions and navigation labels** are in [page-metadata.ts](../src/content/page-metadata.ts). When
  changing the author’s name, role or location, also review the titles and Home description. They contain their own copy
  of those details.
- **Home’s greeting** is in
  [intro-output.tsx](../src/pages/home-page/home-terminal-panel/intro-output/intro-output.tsx). The
  [terminal panel](../src/pages/home-page/home-terminal-panel/home-terminal-panel.tsx) sets the commands it types. The
  [navigation menu](../src/pages/home-page/home-terminal-panel/navigation-menu/navigation-menu.tsx) holds the short
  description beside each destination.
- **Work’s headline and introduction** are in [work-page-content.ts](../src/content/work-page-content.ts). **Personal’s
  bio, current interests and contact message** are in
  [personal-page-content.ts](../src/content/personal-page-content.ts).
- **Projects** are in [projects.ts](../src/content/projects.ts). `projectIds` lists the projects for Personal and the
  console. `workGraphProjectIds` selects and orders the ones shown as commits on Work. When the featured projects
  change, review Work’s introduction and page description. If the count changes, update Work’s headline and Home’s menu
  description too.

Run `pnpm test` to check the rendered text and console replies. Update assertions that quote copy you intentionally
changed. Run `pnpm check` before finishing.

## Add a page

For a new page at `/<id>/`, choose a lowercase ID that is available as both a URL path and a
[console command](../src/components/console-overlay/console-commands.tsx). The
[architecture walkthrough](architecture.md) explains how each page becomes an HTML file.

1. Add the id, navigation label, title and description to [pageMetadata](../src/content/page-metadata.ts). Its position
   determines the order in the navigation and Home menu. The console picks up the id as a command automatically.
2. Create `src/pages/<id>-page/<id>-page.tsx` and export the page component. It supplies the content inside the shared
   `<main>`. [PersonalPage](../src/pages/personal-page/personal-page.tsx) is an example. For page-specific styles,
   follow the [CSS conventions](conventions.md#styles).
3. Add the component’s `#pages/<id>-page/<id>-page` entry to the `"imports"` field in [package.json](../package.json).
   Import it by that name in [entry-prerender.tsx](../src/entry-prerender.tsx) and add it to `pageComponents` under its
   id. For import errors, see [Modules and imports](modules-and-imports.md).
4. Add a description under the same id in the Home
   [navigation menu](../src/pages/home-page/home-terminal-panel/navigation-menu/navigation-menu.tsx).
5. If the page needs its own browser behaviour, create `mount-<id>-page.ts` alongside the component and expose it in
   `package.json` the same way. Register the mount function in `pageMounters` in
   [entry-browser.ts](../src/entry-browser.ts). It receives the current `<main>` and returns a function that stops the
   page's timers and removes its listeners when the visitor leaves. A page with only shared behaviour, such as Personal,
   can skip this step.
6. Add the URL to the [route examples](../src/content/page-metadata.test.ts) and the expected HTML file to the
   [prerender tests](../src/entry-prerender.test.ts). Include the new page in the
   [rendered markup checks](../src/prerendered-output.test.tsx) and its URL in the
   [browser check for missing CSS](../tests/e2e/css-modules.spec.ts). Extend the
   [navigation test](../tests/e2e/navigation.spec.ts) to follow the new link and check that the destination appears.
   Cover any new interaction in the browser. Playwright defaults to reduced motion, so tests for animated playback need
   `test.use({ reducedMotion: "no-preference" })`.

Run `pnpm typecheck` for quick feedback on missing imports, page components or menu descriptions. Run `pnpm check`
before finishing. It also builds the site and exercises it in a browser.

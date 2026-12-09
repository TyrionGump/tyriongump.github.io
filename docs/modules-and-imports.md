# Modules and imports

A module in this repository is a folder. Within a module, keep a private helper in the deepest folder that contains all
its callers. Give a group of files its own folder when they serve one purpose and callers need only one or two of them.
If callers keep reaching into private helpers, reconsider which module owns the shared work.

## What a module exposes

- Keep page-specific UI with its page under `src/pages/`. Put shared UI such as the site navigation in
  `src/components/`. Each folder directly under either directory is a top-level module. It exposes a main file named
  after the folder and any `mount-*` files. A smaller module inside it follows the same convention, with its public
  files available to its parent and siblings.
- `src/lib/` and `src/content/` are each a top-level module. Callers can import individual helpers and data files,
  including those in subfolders.
- `src/styles/` exposes the shared stylesheets through [index.css](../src/styles/index.css). A component imports its own
  CSS Module directly.
- The files directly in `src/` together form the module that assembles the site. The build plugins in `vite-plugins/`
  form another top-level module.

For example, the [Work commit row](../src/pages/work-page/commit-row/commit-row.tsx) uses the main file of its sibling
module, `../graph/graph`. The row and its nested
[source viewer](../src/pages/work-page/commit-row/source-viewer/source-viewer.tsx) both use `commit-formatting.ts`, so
it lives in `commit-row/`. The viewer imports it through `../commit-formatting`. The
[prerender entry point](../src/entry-prerender.tsx) imports the Work page itself through `#pages/work-page/work-page`.

## Which path to use

Use a relative path within a top-level module. Both `./` and `../` are fine as long as the path stays inside that module
and respects its smaller modules' public files. When importing TypeScript across top-level modules in `src/`, use the
target’s `#` name from [package.json](../package.json). For example, the source viewer imports `PromptSymbol` through
`#components/terminal-parts/terminal-parts`.

The allowed imports depend on the caller.

- `lib/` holds general helpers and cannot import from `#pages/`, `#components/` or `#content/`. A `#lib/` import within
  `lib/` is allowed.
- `content/` uses relative paths to its other files. It cannot use any `#` import, including `#content/`.
- Pages and components cannot use a `#` import for a page or a `mount-*` file. The site's entry points assemble pages
  and mount shared components. A page can still import its own nested mount functions by relative path.
- `vite-plugins/` cannot use `#` imports. Pass site-specific inputs to a plugin from `vite.config.ts`.

## What the checks cover

TypeScript resolves `#` names using the package import map. The [module-boundary test](../src/module-boundaries.test.ts)
checks quoted import paths in TypeScript under `src/` and `vite-plugins/`. It rejects relative paths that cross
top-level modules, forbidden `#` imports and `#` paths containing a `.` or `..` segment. The
[pre-commit hook](../.githooks/pre-commit) runs this test.

Reviewers check file placement, the names of module entry points and access to private helpers inside a top-level
module. The boundary test also skips paths built from template strings, `import.meta.glob`, `new URL(…)` and CSS
`@import`. Check the targets when reviewing changes to any of these.

## When an import fails

- **TypeScript reports `Cannot find module '#…'` or Vite reports a missing specifier.** Check the path against
  `package.json`. The `#lib/*` and `#content/*` entries map to `.ts` files. A new public page or component entry point
  needs its own mapping. If the target is a private helper, use the module's public file or reconsider where the shared
  code belongs.
- **Lint reports `import/no-cycle`.** Trace which files import each other. If both need the same code, move that code
  into a file they can both import. Use `import type` for a type-only dependency. It disappears from the compiled
  JavaScript.
- **Lint reports `import/no-unassigned-import` for a stylesheet.** Link shared styles through `src/styles/index.css` or
  import a component's CSS Module as `styles`. See the [style conventions](conventions.md#styles).

The reasons for using a package import map and checking only top-level boundaries are in the
[module boundary decisions](decisions/modules-and-styles.md#module-boundaries).

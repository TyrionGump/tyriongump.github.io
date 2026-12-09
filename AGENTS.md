# Notes for coding agents

This repository is a personal portfolio site: Vite, TypeScript 7, TSX rendered by Preact at build time, and swup for
page changes. `README.md` says how to run it. `docs/architecture.md` explains the structure, and `docs/decisions.md`
says why it is that way. Read both before you change the structure or undo a decision.

## Checks

- `corepack pnpm check` runs every check that CI runs. Run it before you say that a change is done.
- Use the Node version in `.nvmrc`. `README.md` explains the nvm trap.
- When you add a test or a check, break the code on purpose once and confirm that the check fails.

## Modules

- Every folder is a module, and it shows outside code only what that code needs. In these notes, "module" means a
  folder, not one file.
- A module under `src/components/` or `src/pages/` shows its main file, which has the same name as the folder, and its
  `mount-*` files. `src/lib/` and `src/content/` show every file, including their subfolders.
- A top-level module is `src/lib/`, `src/content/`, `src/styles/`, or one folder in `src/components/` or `src/pages/`.
  The files directly in `src/` form one more, and `vite-plugins/` is one outside `src/`.
- Use a `#` name from `package.json` `"imports"` to reach another top-level module. A relative import stays inside its
  own top-level module, so smaller modules may use `../` to share their parent's files.
- `lib/` uses no `#` name from the site, and `content/` uses no `#` names. Pages and components cannot use a `#` import
  for a page or a `mount-*` file. `src/module-boundaries.test.ts` checks these rules.
- A parent uses only the main file and `mount-*` files of its smaller modules. No check covers this, so keep to it in
  review.
- Put each file in the deepest folder that holds everything that uses it.
- Give a group of files its own folder only when they serve one purpose and the rest of the code needs only one or two
  of them.

## Conventions

- Keep components pure. Start browser behaviour in `mount-*` files, which can use private helpers for DOM work. An
  inline script sets the document's `data-js` marker during HTML parsing.
- Script finds elements only through `data-*` attributes, never by class.
- Every timer and listener goes through a `CleanupScope`.
- `src/styles/index.css` lists every shared stylesheet, in cascade order.
- A module's own styles are a `*.module.css` file next to its component. The component imports it as `styles` and reads
  each class as `styles.name`, so class names are camelCase. Write a shared keyframe name as `global(fade-in)`. A
  keyframe that only one module uses goes in that module's CSS Module.
- Share markup through a component and a value through a token in `design-tokens.css`. Never use another top-level
  module's CSS Module class. The only shared classes are the layout classes in `src/styles/`, such as `site-column`.
- Script sets state as `data-*` attributes, not as classes.
- Write a comment only for a reason that the code cannot show, in one or two full sentences.

## Commits

- Commit only when the owner asks. Follow `.gitmessage`.

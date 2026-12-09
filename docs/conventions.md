# Code conventions

## Rendering and browser behaviour

Keep TSX components pure. They render markup from data and can run in Node during the build. Start browser behaviour in
a `mount-*` file, with private helpers as needed. For example, `WorkPage` renders the commit graph and `mountWorkPage`
starts drawing it. Browser code can also render a component when it needs new markup, such as a console reply. See the
[architecture walkthrough](architecture.md) for when a page mounts and unmounts.

Give each timer and event listener to the [`CleanupScope`](../src/lib/cleanup-scope.ts) that owns its lifetime. Use
`scope.onDispose()` to release other resources, for example to disconnect an observer. A page mount returns a function
that disposes of its scope before navigation replaces the markup. For a pause in an async sequence, use
`await scope.delay(ms)`. If the scope is disposed during the pause, the sequence stops there.

Look for a code change before suppressing `no-await-in-loop`. If each iteration must wait for the previous one to
finish, explain that dependency at the loop.

## DOM hooks and state

Give elements that scripts need to identify a `data-*` attribute. In the Home menu, the mount function finds links by
`[data-home-terminal-menu-option]`, sets `data-selected` on the current option, and leaves its appearance to CSS. Use
the same pattern for state that CSS needs to read. Keep class names for styling so a CSS rename cannot break a script.
Ordinary DOM queries can still use HTML semantics, as when the browser entry finds the page's `main` element.

An inline script sets `data-js` on `<html>` during parsing. CSS can use that marker to prepare a scripted animation
while keeping its content visible when JavaScript is disabled.

## Styles

Put a component's styles in a `*.module.css` file beside it. Import the file by relative path as `styles`, name its
classes in camelCase, and read each as `styles.name`. The [CSS Module class test](../src/css-module-classes.test.ts)
checks that each class exists and has a use.

Keep CSS Module classes inside their [top-level module](modules-and-imports.md). Two parts of the Work page can
cooperate on styling a graph node because they belong to the same module. Across top-level modules, share markup through
a component such as `Caret` and values through a token such as `--terminal-selection` in
[`design-tokens.css`](../src/styles/design-tokens.css). Shared layout classes such as `site-column` are available to
every module.

List every shared stylesheet in [`src/styles/index.css`](../src/styles/index.css) in cascade order. The
[HTML head](../src/html-document.tsx) links it before the CSS Modules so the browser can load styles before the page
script runs. Loading CSS from the browser script can briefly show an unstyled page during development. The
[linter](../.oxlintrc.json) rejects imports such as `import "./styles.css"`.

When a visitor requests reduced motion, show the final state of scripted sequences immediately. Skip movement and
repeating effects. A one-time fade or colour change is fine. Keep each component’s reduced-motion rules beside its
animation rules. The [browser tests](../tests/e2e/reduced-motion.spec.ts) watch for movement and effects that repeat
indefinitely.

Keep a keyframe used by just one module in its CSS Module, as with the caret's blink. For a shared keyframe, write
`global(fade-in)` in the CSS Module so the compiled animation name matches its shared definition.

For the reasons behind the styling rules and the choice of a class-usage test, see the
[CSS Modules decision](decisions/modules-and-styles.md#css-modules).

## Comments

Use one or two sentences to explain a reason the code cannot show. Put details callers need in a JSDoc comment
(`/** … */`) on the declaration so they appear on hover. Keep explanations of local choices beside the relevant code.

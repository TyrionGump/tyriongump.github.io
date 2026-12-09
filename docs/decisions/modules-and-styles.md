# Modules and styles

## Module boundaries

A page has two entry points when it needs browser behaviour. The build imports the page component to make HTML. The
browser imports its mount function to attach behaviour to that HTML. Keeping those entry points separate matters on
Work, where rendering the code samples needs a syntax highlighter. Routing both imports through a shared `index.ts` can
pull that highlighter into the browser download. The [browser bundle test](../../tests/e2e/shipped-javascript.spec.ts)
checks that build-time code stays out.

The package import map gives each public page and component file a name that TypeScript and Vite both resolve. Adding a
helper to a page's folder keeps it private to that page. A test checks imports that cross top-level boundaries, where a
relative path could bypass the map. Inside a top-level module, relative paths let a parent and child share a private
helper. Reviewers can decide where that helper belongs without maintaining an import resolver for every level of
nesting. See [Modules and imports](../modules-and-imports.md) for the rules and examples.

## CSS Modules

A CSS Module gives each component its own class names. A contributor can move its markup and styles together or rename a
class without searching unrelated components for naming conflicts. Where Home and the console need the same terminal
markup, they share a component that owns its styles. Where they only need the same selection colour, each keeps its own
short `::selection` rule and reads the colour from a shared token. Either component can change which elements it styles
without affecting the other.

A misspelled class can leave an element unstyled without causing a render error. The project checks class references in
source so a typo in a rarely used console reply can be caught without running that command. Comparing references with
definitions also finds unused classes. The tradeoff is that each class reference must take a form the check can
recognise. The [style conventions](../conventions.md#styles) show that form.

Shared stylesheets load in a deliberate order. Component styles rarely compete because their class names are local. Even
where the Work commit row and graph style the same node, the open row's more specific selector wins whichever stylesheet
loads first. This keeps their precedence clear without introducing cascade layers.

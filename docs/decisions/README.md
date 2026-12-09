# Design decisions

These notes explain why the site is built this way. For a walkthrough or instructions for making a change, see
[Working on the site](../README.md).

- [Rendering](rendering.md) — why each route gets its own HTML document and how Preact and Vite work together.
- [Browser behaviour and design](browser-and-design.md) — why the site uses swup, native animations, and self-hosted
  fonts.
- [Modules and styles](modules-and-styles.md) — why modules expose specific files and how CSS classes stay local.

## Maintaining these notes

Explain the problem the current choice solves and any tradeoff worth knowing before changing it. When the choice
changes, rewrite its explanation. Git preserves earlier decisions.

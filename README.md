# tyriongump.github.io

A personal site built around one idea: the whole thing behaves like a terminal session. Home is a shell window that
types `whoami` and answers itself, Work is a `git log --graph` whose commits are the projects, and a console overlay
takes real commands from anywhere.

Vite + TypeScript 7, TSX rendered by Preact, mostly at build time, swup for page changes in place. pnpm, oxlint, oxfmt,
Vitest, Playwright.

```bash
pnpm install
pnpm exec playwright install chromium # once: the browser for browser tests
pnpm dev # dev server
pnpm check # typecheck, lint, format, test, build, browser tests — what CI runs
```

`pnpm install` also turns on a pre-commit hook that checks formatting, lint and the module rules.

Node 24, pinned by `.nvmrc`, which is also what CI reads. If you use nvm, editors and scripts may not see it and use an
older `node` from `PATH` instead. An old Node fails with errors that do not name the cause.

---

## ⚠ The content is placeholder

Every project — ledger, harbor, prism, sift — is **invented**, metrics and commit hashes included. `andrew@example.com`
is not a real address.

This is a portfolio with "open to work" on it. Replace the records in
[`src/content/projects.ts`](src/content/projects.ts) before publishing.

---

## Deploying

Push to `main`. [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs the same checks as `pnpm check`,
then publishes `dist/`.

**One manual step first:** Settings → Pages → Build and deployment → Source → **GitHub Actions**. Nothing deploys until
that is set.

The site is a GitHub Pages user site at the domain root, so Vite's default `base` of `/` is right.

---

## Docs

- [architecture.md](docs/architecture.md): how the site works, where things are, how to change the text, the import
  rules, the tests, and how to add a page.
- [decisions.md](docs/decisions.md): why each main choice was made, and what was rejected.

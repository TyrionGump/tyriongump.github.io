# tyriongump.github.io

A personal site built around one idea: the whole thing behaves like a terminal session. Home is a shell window that
types `whoami` and answers itself, Work is a `git log --graph` whose commits are the projects, and a console overlay
takes real commands from anywhere.

## Run locally

Use the Node version in [`.nvmrc`](.nvmrc), as CI does. With nvm, run `nvm use` in the project directory. If a command
fails only in your editor, run `node --version` in that environment. If you use Corepack and `pnpm` is missing, run
`corepack enable pnpm`.

```bash
pnpm install
pnpm dev
```

`pnpm install` also enables the pre-commit hook for formatting, lint, and module boundaries. To run the same checks as
CI, install the browser used by Playwright and run the full check.

```bash
pnpm exec playwright install chromium
pnpm check
```

## Deploying

**Before publishing**, replace the invented projects, metrics, commit hashes, and placeholder contact email. See
[Edit site content](docs/changing-the-site.md#edit-site-content) for the project records and the copy that describes
them.

In the repository settings, go to Pages → Build and deployment → Source and select **GitHub Actions**. Push to `main`.
The [deployment workflow](.github/workflows/deploy.yml) runs the checks and publishes `dist/` at the domain root.

## Documentation

The [documentation guide](docs/README.md) covers how the site works, how to change it, and the reasons behind its
design.

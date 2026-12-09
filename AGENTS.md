# Working in this repository

Use the Node version in `.nvmrc`. See the [project README](README.md#run-locally) for setup.

Before changing the site structure, read [How the site works](docs/architecture.md) and the
[decision](docs/decisions/README.md) behind the part you're changing. Follow the
[coding conventions](docs/conventions.md) for components, browser behaviour, and CSS.

When placing a file or reviewing an import, follow [Modules and imports](docs/modules-and-imports.md). Under
`src/pages/` and `src/components/`, check that callers use a nested module’s public files. The automated check covers
top-level boundaries.

When you add a test or a check, deliberately break the behaviour it covers, confirm that it fails, and restore the
working code. Run `corepack pnpm check` before calling a change complete.

Commit only when the owner asks. Follow the [commit message template](.gitmessage).

# Contributing to `valibot-validation-error`

Thank you for contributing! This repository is a pnpm workspace containing:

- `.` — the zero-dependency `valibot-validation-error` npm package
- `website/` — the Vite + React + Tailwind v4 documentation site & live playground

## Prerequisites

- Node.js 22.18 or later for development (the published package supports Node 20 and later)
- `pnpm` matching `packageManager` in `package.json`

## Setup

```bash
pnpm install
```

## Common Commands

### Library (`.`)

| Command              | Description                                         |
| -------------------- | --------------------------------------------------- |
| `pnpm test`          | Run unit tests (Vitest)                             |
| `pnpm test:types`    | Run type-level tests against real Valibot v1        |
| `pnpm lint`          | Run Biome lint & format checks                      |
| `pnpm format`        | Auto-format with Biome                              |
| `pnpm build`         | Build dual ESM/CJS + `.d.ts`/`.d.cts` with `tsdown` |
| `pnpm test:bundle`   | Verify tree-shaking and gzipped bundle budgets      |
| `pnpm check:exports` | Verify package exports with `publint` and `attw`    |
| `pnpm check`         | Run all library checks end-to-end                   |

### Website & Playground (`website/`)

| Command                           | Description                                     |
| --------------------------------- | ----------------------------------------------- |
| `pnpm dev:web`                    | Start Vite dev server for the docs & playground |
| `pnpm --filter website typecheck` | Type-check the website                          |
| `pnpm build:web`                  | Build the static website into `website/dist`    |
| `pnpm preview:web`                | Preview the built website locally               |
| `pnpm --filter website test`      | Run the website unit tests                      |
| `pnpm test:web`                   | Test the built website in a browser             |

The changelog page, bundle sizes, `sitemap.xml` and `llms.txt` are generated when the website is built, so run `pnpm build` first and edit `CHANGELOG.md` or `website/src/data/docs.ts` instead of the output.

## Code Guidelines

- Keep runtime dependencies at **zero** for the published library.
- Keep `minimal(fromValiError)` tree-shakeable and within the gzipped budget in `test/bundle-size.test.ts`.
- Never leak raw user input values when `includeReceived` is `false` or when a path matches `redactPaths`.
- Run `pnpm check:all` and `pnpm test:web` before opening a PR.

## Release Process

Releases are published directly via GitHub Actions trusted publishing (`.github/workflows/release.yml`):

1. Update `"version"` in `package.json` and add a new section to `CHANGELOG.md`.
2. Commit and push to `main`.
3. Create and publish a GitHub Release tagged `vX.Y.Z`.
4. The `Release` workflow runs all checks and executes `npm publish --provenance --access public`.
5. The `Deploy Pages` workflow automatically updates the documentation site on pushes to `main`.

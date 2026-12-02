# Contributing to Chrysalide

Thanks for your interest in contributing! This guide will get you set up and running tests in under 15 minutes.

## Prerequisites

- **Node.js** >= 22
- **pnpm** 11 (pinned in `packageManager`)

## Installation

```bash
git clone https://github.com/kushiemoon-dev/chrysalide.git
cd chrysalide
pnpm install
```

## Available Scripts

| Command                  | Description                                 |
| ------------------------ | ------------------------------------------- |
| `pnpm dev`               | Dev server (http://localhost:5173)          |
| `pnpm build`             | Static production build                     |
| `pnpm lint`              | ESLint                                      |
| `pnpm check`             | svelte-check (types and Svelte diagnostics) |
| `pnpm check:locale-keys` | Fails if FR/EN/DE message files drift       |
| `pnpm test`              | Unit tests (watch mode)                     |
| `pnpm test:run`          | Unit tests (single run, CI)                 |
| `pnpm test:coverage`     | Tests + coverage report                     |
| `pnpm test:e2e`          | Playwright E2E tests                        |
| `pnpm format`            | Format all code                             |
| `pnpm format:check`      | Check formatting                            |

## Development Workflow

### 1. Create a branch

```bash
git checkout main
git pull origin main
git checkout -b feat/my-feature
```

### 2. Code

- Follow existing style (ESLint + Prettier run automatically via pre-commit hook)
- TypeScript strict: no `any`, no `@ts-ignore`
- Immutability: always create new objects, never mutate

### 3. Test

```bash
pnpm test:run          # unit tests
pnpm test:coverage     # check coverage (>60%)
pnpm test:e2e          # E2E (requires Chromium: npx playwright install chromium)
```

### 4. Commit

The pre-commit hook automatically runs ESLint and Prettier on staged files.

Commit message format:

```
<type>: <description>

<optional body>
```

Types: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`

### 5. Pull Request

- Base branch: `main`
- Describe changes and test plan
- CI (GitHub Actions) runs: lint, locale keys check, svelte-check, unit tests, build, E2E

## Project Structure

```
src/
  routes/       # SvelteKit pages (one folder per module)
  lib/
    components/ # Svelte components, one folder per module, plus ui/ primitives
    db-*.ts     # Data access, one module per Dexie table
  messages/     # fr.json, en.json, de.json
e2e/            # Playwright E2E tests
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for details.

## Conventions

### Files

- Organize by feature/domain, not by type
- Target 200-400 lines per file, max 800
- One component = one file

### Tests

- Unit tests in `src/lib/*.test.ts` (Vitest + jsdom)
- E2E tests in `e2e/*.spec.ts` (Playwright)
- Component tests use Testing Library for Svelte; IndexedDB is faked with `fake-indexeddb`

### Translations

- Add every new string to `src/messages/fr.json` (source), `en.json` and `de.json`
- `pnpm check:locale-keys` runs in CI and fails on missing keys

### Database

- Dexie.js (IndexedDB), no backend
- All data stays on the user's device
- Versioned schema in `src/lib/db-schema.ts`: add a new `db.version(n)` with an upgrader, never edit an existing version

## Sensitive Data

- **Never** hardcode secrets (API keys, tokens)
- `.env*` files are in `.gitignore`
- Local tracking files (`task_plan.md`, `findings.md`, `progress.md`, `notes.md`) are git-ignored

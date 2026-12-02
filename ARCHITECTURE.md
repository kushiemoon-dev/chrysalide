# Chrysalide Architecture

Medical PWA for HRT transition tracking, 100% local, zero backend.

## Tech Stack

| Layer      | Technology                                  |
| ---------- | ------------------------------------------- |
| Framework  | SvelteKit 2 + Svelte 5, `adapter-static`    |
| Language   | TypeScript                                  |
| CSS        | Tailwind CSS 4 + bits-ui primitives         |
| Database   | Dexie.js (IndexedDB)                        |
| Icons      | `@lucide/svelte`                            |
| Export     | jsPDF + modern-screenshot, qrcode (QR sync) |
| i18n       | Rune-based store (`src/lib/i18n.svelte.ts`) |
| Unit tests | Vitest + Testing Library + fake-indexeddb   |
| E2E tests  | Playwright                                  |
| Tooling    | pnpm, ESLint, Prettier, husky + lint-staged |

## Local-First Architecture

```
[Browser]
    |
    +-- SvelteKit (static build, client-side only)
    |       |
    |       +-- Routes (src/routes/**/+page.svelte)
    |       +-- Components (src/lib/components/)
    |       +-- Business logic (src/lib/)
    |
    +-- IndexedDB (Dexie.js)
    |       |
    |       +-- 14 tables, 8 schema versions
    |       +-- Automatic migrations
    |
    +-- Service Worker (static/sw.js, production only)
    |       |
    |       +-- Offline cache
    |       +-- Notifications
    |
    +-- QR Sync (optional)
            |
            +-- Export: data -> chunks -> QR codes
            +-- Import: scan QR -> reassemble -> DB
```

No network request carries user data. The deployment only serves static assets (`vercel.json` rewrites every route to the `200` fallback page).

## Database Schema

Defined in `src/lib/db-schema.ts`, one `db-*.ts` module per domain on top of it.

### Tables

| Table              | Key    | Indexes                                                       |
| ------------------ | ------ | ------------------------------------------------------------- |
| `medications`      | `++id` | name, type, isActive, startDate                               |
| `medicationLogs`   | `++id` | medicationId, timestamp, taken, applicationZone               |
| `bloodTests`       | `++id` | date, practitionerId                                          |
| `physicalProgress` | `++id` | date                                                          |
| `appointments`     | `++id` | date, type, practitionerId, actId, objectiveId                |
| `practitioners`    | `++id` | name, specialty, lastUsed, usageCount                         |
| `journalEntries`   | `++id` | date, mood, \*tags                                            |
| `objectives`       | `++id` | category, status, targetDate, actCategory, source             |
| `milestones`       | `++id` | objectiveId, achieved, order                                  |
| `treatmentChanges` | `++id` | medicationId, date, changeType                                |
| `reminders`        | `++id` | type, enabled                                                 |
| `userProfile`      | `++id` | -                                                             |
| `acts`             | `++id` | category, status, createdAt (legacy, kept until a later drop) |
| `actTodos`         | `++id` | actId, done, order (legacy, kept until a later drop)          |

### Schema Versions

| Version | Changes                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------- |
| v1      | Core tables (medications, logs, bloodTests, progress, appointments, reminders, userProfile)       |
| v2      | `applicationZone` on medicationLogs (gel tracking)                                                |
| v3      | journalEntries, objectives, milestones, treatmentChanges                                          |
| v4      | practitioners                                                                                     |
| v5      | appointments linked to practitioners                                                              |
| v6      | `cost` on appointments                                                                            |
| v7      | acts, actTodos; `practitionerId` on bloodTests; `actId` on appointments; date normalizing upgrade |
| v8      | Acts merged into objectives, actTodos into milestones, appointments remapped to `objectiveId`     |

The legacy `/acts` routes redirect to objectives.

## App Routes

| Route            | Page                                       |
| ---------------- | ------------------------------------------ |
| `/`              | Dashboard                                  |
| `/medications`   | Medications                                |
| `/bloodtests`    | Blood tests                                |
| `/progress`      | Physical progress                          |
| `/journal`       | Personal journal                           |
| `/objectives`    | Transition objectives (incl. acts)         |
| `/appointments`  | Appointments, annual calendar              |
| `/practitioners` | Practitioners (incl. labs)                 |
| `/resources`     | Resources and FAQ                          |
| `/settings`      | Preferences, theme, export/import, QR sync |
| `/onboarding`    | First-run flow                             |

## Component Organization

```
src/lib/components/
  ui/              # Shared primitives: AuroraBackground, GaugeMeter, GlassNav,
                   # DesktopNav, MonthCalendar, ExportButton, ThemeSwitch, ...
  medications/  bloodtests/  progress/  journal/  objectives/
  appointments/  practitioners/  onboarding/  settings/
```

## Business Logic Modules (`src/lib/`)

| Module                      | Responsibility                                        |
| --------------------------- | ----------------------------------------------------- |
| `db.ts`, `db-schema.ts`     | Dexie instance, schema and migrations                 |
| `db-*.ts`                   | One data-access module per table (CRUD, aggregations) |
| `db-export-import.ts`       | Backup export and import                              |
| `types.ts`                  | TypeScript interfaces                                 |
| `constants.ts`              | Medication types, blood markers, reference ranges     |
| `auto-validation.ts`        | Dose auto-validation, catches up missed doses         |
| `notifications.ts`          | Notification preferences and frequency calculations   |
| `notification-scheduler.ts` | Scheduling through the service worker                 |
| `qr-sync.ts`                | Chunk splitting, QR generation, reassembly            |
| `onboarding.ts`             | Onboarding state                                      |
| `theme.svelte.ts`           | Light/dark theme, system preference                   |
| `i18n.svelte.ts`            | Locale store (FR, EN, DE), date-fns locale mapping    |
| `objective-templates.ts`    | Pre-configured objective templates                    |
| `resources-data.ts`         | FAQ content and resources (static)                    |

Translations live in `src/messages/{fr,en,de}.json`. `pnpm run check:locale-keys` fails if the three files drift apart.

## Medical Safety

`constants.ts` holds a hematocrit watch threshold (52) and alert threshold (54), with the source recorded next to the value. Blood markers carry reference ranges per context.

## CI/CD Pipeline

```
Push/PR to main
    |
    +-- GitHub Actions (ci.yml)
    |       |
    |       +-- lint
    |       +-- check:locale-keys
    |       +-- check (svelte-check)
    |       +-- test:run
    |       +-- build
    |       +-- test:e2e (Playwright, Chromium)
    |
    +-- prod-smoke.yml (production smoke check)
    |
    +-- Vercel (static deployment)
```

## Technical Decisions

| Decision               | Rationale                                      |
| ---------------------- | ---------------------------------------------- |
| IndexedDB (no backend) | Medical data privacy, zero server              |
| QR sync (no cloud)     | Device-to-device transfer without accounts     |
| SvelteKit static       | Prerendered shell, PWA, client-side routing    |
| Dexie.js               | Clean API over IndexedDB, versioned migrations |
| bits-ui + Tailwind     | Accessible primitives, no component lock-in    |
| Vitest                 | Fast, native ESM support                       |

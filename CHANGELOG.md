# Changelog

## v3.0.2 (2026-12-04)

### Fixes

- Appointments: the cost block shows the total since the start next to the year total, and no longer disappears when nothing was paid this year
- Today: the last blood test block links to the full blood tests page

## v3.0.1 (2026-12-03)

### Fixes

- The Today summary no longer reads "1 prises faites sur 2" in French; it now says "Prises faites : 1 sur 2"
- Practitioners: each bubble shows the person's name, and the specialty filter uses chips instead of a drop-down
- Progress: the "no photo yet" text in the before/after comparer stays in the visible half instead of being cut by the handle
- Treatments: the timeline axis shows day and month when the span is under a year, so the ticks no longer repeat the same month

### Documentation

- README rewritten, with four English screenshots of the current interface
- Changelog entry added for 3.0.0

## v3.0.0 (2026-12-03)

### New features

- Redesigned the whole interface: a calmer look with self-hosted fonts, a side menu on desktop and a four-entry bottom bar on mobile (with an "All" sheet for the rest)
- Rebuilt the 11 pages on shared components: Today, Treatments, Journal, Blood tests, Appointments, Practitioners, Goals, Progress, Resources, Settings and first steps
- Treatments: month calendar per medication, injection zone rotation, stock count with "I bought a box" (only when stock is tracked), undo of a dose
- Blood tests: values by marker with reference bands, hand-drawn charts with a keyboard and touch crosshair, optional photo
- Journal: quick mood on Today, an inline composer, private entries that never leave the journal
- Progress: before/after comparer with a draggable handle and a "hide photos" option
- Goals: stepwise path, steps can be renamed and given a planned date
- Settings: backup banner, export with or without photos, QR export, choice of pages to follow, erase everything with a confirmation word
- Resources and FAQ merged in one searchable page, prerendered and exposed to search engines
- Medication auto-validation catch-up moved to a shared module and run from Today and the medications calendar
- Storage moves to Dexie v9: a preferences table, and a transition path kept in the profile

### Fixes

- Deep links and the PWA offline cache work again after the SvelteKit rewrite; clean URLs make nested prerendered pages serve
- Auto-validation catch-up is bounded by a "since" marker, so it can no longer flood the log
- Date-only fields use local time instead of UTC; private journal entries and cost data no longer show where they should not
- Dose reminder text is translated, the page language follows the app language, and immutable assets are cached
- Past appointments are sorted and grouped by month; appointments linked to a goal are sorted by date and time
- The v2 profile saved in the browser is copied into the database before Today reads it
- Undoing a dose no longer adds a unit to the stock when that dose did not use one (month calendar, empty stock)
- A second mood on the same day keeps the energy, sleep and tags of the first
- Erasing everything also clears the old profile, so the first steps come back
- Importing a file that is not a backup is refused before anything is erased
- First steps use the full page width on desktop
- Old routes redirect to their new pages (`/acts`, `/resources/faq`, `/journal/:id/edit`, and others)

### Internal

- Migrated to SvelteKit 3
- Patched vulnerable dependencies (vitest path traversal, cookie boundary check, minimatch)
- README, ARCHITECTURE and CONTRIBUTING rewritten for SvelteKit
- Production smoke test points at the real domain and checks `/resources`
- Test suite grown to 551 unit tests and 156 end-to-end tests

### Notes

- No data is lost on update: existing accounts open on Today with their data
- Dark theme by default

## v2.0.0 (2026-09-06)

### Features

- Migrated the app from Next.js to SvelteKit 2 and Svelte 5
- Rebuilt every screen on a new design system: dashboard, medications, blood tests, appointments, practitioners, journal, objectives, progress, resources, settings, and onboarding
- Added a desktop layout with its own nav rail and route-based content width, alongside the existing mobile nav
- Added shared UI primitives (aurora background, glass gauge, nav components) and sharpened the purple-tinted theme with action-feedback animations
- Added a hematocrit safety threshold, patch rotation tracking, and a stock estimate for medications
- Added practitioner-facing PDF/PNG export for blood test and progress charts
- Added QR sync export/import UI and wired up the notifications boot sequence
- Prerendered the home page with real meta tags for SEO

### Fixes

- Vercel was serving the app as a Next.js build; told it explicitly this is a static build, then added a 200.html fallback for every route so client-side routing survives a hard refresh

- Medication auto-validation now catches up every missed dose since a treatment's start date instead of only today and yesterday, and no longer depends on a 5 minute interval that dies once the PWA is backgrounded
- App icon replaced with the chrysalis mark cropped from the banner logo, recentered with margin to survive maskable safe-zone cropping
- Dashboard now shows proper empty states when there are no medications or appointments
- Restored the full-year overview on the appointments calendar and native dialog centering broken by Tailwind preflight
- Calmed the dark-theme aurora background and added grain/vignette
- Desktop dashboard timeline hidden below 1024px; mobile nav labels stay visible instead of active-only
- Nav and theme-switch labels now route through i18n instead of hardcoded French
- Restored the document title and the `/acts` redirect

### Internal

- E2E suite ported to the Svelte markup and native dialogs
- CI workflow and Playwright config adapted to the SvelteKit stack
- Test coverage added for the desktop nav rail and its breakpoints

## v1.3.1 (2026-07-11)

### Fixes

- Service worker no longer registers in development, since it was fighting Turbopack's Fast Refresh and causing a reload loop
- `postcss` bumped and pnpm overrides moved to `pnpm-workspace.yaml`, resolving 1 Dependabot advisory (XSS)

### Internal

- `db.ts` split into domain-focused files, with new characterization tests
- Dead code removed (per knip's report)
- French comments and stray UI strings translated to English
- Root screenshot moved into `docs/`

## v1.3.0 (2026-07-06)

### Features

- Objectives now absorb acts: a Dexie v8 migration merges legacy acts into objectives, `/acts/*` routes redirect to `/objectives/*`, and the acts entry was removed from the bottom nav
- Objectives gained a medical act category, practitioner and appointment linking, and appointments can now reference an objective directly
- Added a Playwright e2e job to the CI pipeline

### Fixes

- Patched 44 of 45 Dependabot-flagged vulnerabilities (Next.js, next-intl, Vitest, and their overrides)
- Pinned the `packageManager` field and bumped CI to pnpm v11 and Node.js 22, since local and CI were resolving different lockfile formats
- Fixed `/acts/[id]` redirects landing on `/objectives/undefined`: Next.js 15 makes `params` a Promise that must be awaited, and it was cast directly instead
- Removed the last hardcoded French strings from objective status labels
- Resolved react-hooks compiler errors surfaced by the Next.js 16 upgrade
- Associated the practitioner input with its label for accessibility
- Matched the Playwright locale to the app default, fixing a hydration race in e2e

### Internal

- Extracted shared form-field components for appointments, journal, blood tests, medications, objectives, and practitioners, cutting roughly 2,800 lines of duplicated new/edit form code
- Removed dead code and 5 dependencies (`react-hook-form`, `@hookform/resolvers`, `zod`, `canvas-confetti`, `sharp`) after an audit found no remaining call sites
- Extracted the 4-step CI setup into a composite action, shrinking `ci.yml` from 96 to 68 lines

## v1.2.0 (2026-04-24)

### Features

- Added an acts notebook and a lab address book, alongside a handful of dashboard bug fixes

## v1.1.1 (2026-04-10)

### Features

- Added English and German alongside French, migrating the whole app off hardcoded French strings onto `next-intl` message files
- Improved medication tracking UX based on user feedback

### Fixes

- Resolved Dependabot security alerts across 17 vulnerabilities, then a second pass for the remaining ones
- Bumped Next.js to 16.2.3 and Vite to >=8.0.5 for a security fix
- Polished German and English translation wording after review

## v1.0.0 (2026-02-27)

Initial release.

### Features

- Database schema, core utilities, UI components and app layout
- Medication tracking, blood test and hormone tracking, appointments and practitioner directory, journal and objectives, progress tracking
- Onboarding wizard and dashboard with a recap card
- Settings, resources, and data sync

### Internal

- Unit and E2E test suites
- CI pipeline and code quality tooling

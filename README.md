<div align="center">

<img src="docs/banner.png" alt="Chrysalide" width="600">

# Chrysalide

[![PWA](https://img.shields.io/badge/PWA-Ready-5BCEFA?style=for-the-badge&logo=pwa)](<>)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)
[![Local-First](https://img.shields.io/badge/Privacy-100%25_Local-F5A9B8?style=for-the-badge)](<>)
[![i18n](https://img.shields.io/badge/Languages-FR_%7C_EN_%7C_DE-white?style=for-the-badge)](<>)

**Personal medical tracking for trans people**

_Local-first web app to manage HRT, blood tests, and physical progress_

![Web](https://img.shields.io/badge/Web-PWA-5BCEFA?style=flat-square)
![Privacy](https://img.shields.io/badge/Privacy-100%25_Local-F5A9B8?style=flat-square)
![Dark Mode](https://img.shields.io/badge/Theme-Dark_Mode-1a1a1e?style=flat-square)
![Languages](https://img.shields.io/badge/Languages-FR_%7C_EN_%7C_DE-white?style=flat-square)

</div>

---

## Features

- **Today**: one page with the day's doses, the next appointment, the latest blood test and a quick mood
- **HRT Tracking**: Medications, doses, daily intake, undo, stock estimate and restock, injection and patch rotation, missed-dose catch-up, month calendar per medication
- **Blood Tests**: Hormone results with hand-drawn evolution charts (keyboard and touch crosshair) and a hematocrit safety threshold
- **Practitioner Export**: PDF/PNG export of blood test and progress charts
- **Device Sync**: QR code export/import to move your data between devices, no server involved
- **Resources**: One searchable page for community resources and the FAQ
- **Reference Ranges**: Hormone targets shown for the feminizing and masculinizing paths, none when no path is chosen
- **Physical Progress**: Photos that stay on the device, measurements, before/after comparer, option to hide photos
- **Appointments**: Upcoming and past, reminders, things to prepare, linked practitioners
- **Practitioner Directory**: Contact info, autocomplete, history
- **Journal**: Mood tracking, side effects, custom tags, private entries
- **Objectives**: BLAHAJ visual progress, steps with planned dates, pre-configured templates (HRT, surgeries, legal documents)
- **Multilingual**: available in French, English and German, auto-detected from the browser
- **100% Local**: Data stored only on your device
- **PWA**: Installable on mobile/desktop, works offline
- **Your pages**: Choose which pages the menu shows (for example hide Progress)
- **Dark Mode**: Dark theme by default, light theme available, trans flag colors

---

## Privacy

**Your medical data NEVER leaves your device.**

- 100% local storage (IndexedDB)
- No account required
- No server, no tracking
- Manual export/import for backups
- Open source and verifiable code

---

## Screenshot

<div align="center">

![Chrysalide Screenshot](docs/screenshot.jpg)

</div>

---

## Installation

Chrysalide is a **Progressive Web App (PWA)**: a web app that installs like a native app on your device, without going through an app store.

### Step 1: Open the app

👉 **[chrysalide.kushie.dev](https://chrysalide.kushie.dev)**

---

### Step 2: Install based on your device

<details>
<summary><strong>📱 iPhone / iPad (Safari)</strong></summary>

1. Open the link in **Safari** (not Chrome, not Firefox)
2. Tap the **Share** icon (square with upward arrow)
3. Scroll down and tap **"Add to Home Screen"**
4. Tap **"Add"**

The app appears on your home screen like a regular app.

</details>

<details>
<summary><strong>📱 Android (Chrome)</strong></summary>

1. Open the link in **Chrome**
2. Tap the menu **⋮** (three dots in top right)
3. Tap **"Install app"** or **"Add to Home screen"**
4. Confirm installation

The app appears in your app drawer.

</details>

<details>
<summary><strong>💻 Computer (Chrome / Edge)</strong></summary>

1. Open the link in **Chrome** or **Edge**
2. Click the install icon in the address bar (icon with + or screen)
3. Click **"Install"**

The app opens in its own window, like software.

</details>

<details>
<summary><strong>🦊 Firefox (Desktop)</strong></summary>

Firefox doesn't natively support PWA installation. You can:

- Use the app directly in browser (works great)
- Create a shortcut: Menu → More tools → Create shortcut

</details>

---

### What's a PWA?

A Progressive Web App combines the best of web and native apps:

- ✅ **No store**: Direct installation from browser
- ✅ **Offline**: Works without internet connection
- ✅ **Lightweight**: No heavy download
- ✅ **Auto-update**: Always latest version
- ✅ **Privacy**: Your data stays on your device

---

### Local Development

```bash
git clone https://github.com/kushiemoon-dev/chrysalide.git
cd chrysalide
pnpm install
pnpm run dev
```

Open http://localhost:5173

Other scripts: `pnpm run check` (svelte-check), `pnpm run lint`, `pnpm run test:run` (Vitest), `pnpm run test:e2e` (Playwright), `pnpm run build` (static output).

---

## Tech Stack

| Component | Technology                                               |
| --------- | -------------------------------------------------------- |
| Framework | SvelteKit 3 + Svelte 5, static adapter                   |
| Language  | TypeScript                                               |
| UI        | Tailwind CSS v4 + bits-ui                                |
| Database  | Dexie.js (IndexedDB)                                     |
| Icons     | Lucide (`@lucide/svelte`)                                |
| Dates     | date-fns                                                 |
| Export    | jsPDF + modern-screenshot (PDF/PNG), qrcode (QR sync)    |
| i18n      | Built-in rune-based store, JSON messages (FR / EN / DE)  |
| Fonts     | Bricolage Grotesque, Atkinson Hyperlegible (self-hosted) |
| Tests     | Vitest + Testing Library, Playwright (E2E)               |

---

## Structure

```
src/
├── routes/
│   ├── +page.svelte      # Today
│   ├── medications/      # Treatments
│   ├── bloodtests/       # Blood tests
│   ├── progress/         # Physical progress
│   ├── appointments/     # Appointments
│   ├── practitioners/    # Practitioner directory
│   ├── journal/          # Personal journal
│   ├── objectives/       # Transition objectives
│   ├── resources/        # Resources + FAQ
│   ├── onboarding/       # First steps
│   └── settings/         # Settings, export/import, QR sync
├── lib/
│   ├── components/       # One folder per page, plus kit/ (shared) and shell/ (menu)
│   ├── pages/            # Page logic in plain TypeScript, unit-tested
│   ├── charts/           # Scales and reference ranges for the SVG charts
│   ├── db-schema.ts      # Dexie schema (v9)
│   ├── db.ts             # Re-exports of the db-*.ts data-access modules
│   ├── types.ts          # TypeScript types
│   ├── nav.ts            # Menu model and first-run guard
│   ├── profile.ts        # Transition path and reference-range context
│   ├── objective-templates.ts  # Pre-configured objective templates
│   ├── notifications.ts  # Notifications + scheduler
│   ├── qr-sync.ts        # QR code data transfer
│   └── i18n.svelte.ts    # Locale store
└── messages/
    ├── fr.json           # French translations (source)
    ├── en.json           # English translations
    └── de.json           # German translations
```

---

## Design

A calm look where the trans flag colors stay discreet: they mark what is done, never fill a block.

| Color  | Hex                                 | Usage             |
| ------ | ----------------------------------- | ----------------- |
| Blue   | `#5BCEFA`                           | Accents, links    |
| Pink   | `#F5A9B8`                           | Secondary accents |
| Accent | `#C2356B` (light), `#F7A8C4` (dark) | Buttons, focus    |
| White  | `#FFFFFF`                           | Text, contrasts   |

---

## License

MIT License. See [LICENSE](LICENSE).

---

<div align="center">

Made with love for the trans community

[GitHub](https://github.com/kushiemoon-dev/chrysalide)

</div>

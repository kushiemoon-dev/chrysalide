<div align="center">

<img src="docs/banner.png" alt="Chrysalide" width="600">

### Local-first medical tracking for trans people: HRT, blood tests, appointments and progress

[![Website](https://img.shields.io/badge/website-chrysalide.kushie.dev-5BCEFA?style=flat-square)](https://chrysalide.kushie.dev)
[![GitHub Release](https://img.shields.io/github/v/release/kushiemoon-dev/chrysalide?style=flat-square&color=F5A9B8)](https://github.com/kushiemoon-dev/chrysalide/releases/latest)
[![Stars](https://img.shields.io/github/stars/kushiemoon-dev/chrysalide?style=flat-square&color=5BCEFA)](https://github.com/kushiemoon-dev/chrysalide/stargazers)
[![License](https://img.shields.io/github/license/kushiemoon-dev/chrysalide?style=flat-square&color=gray)](LICENSE)
[![SvelteKit](https://img.shields.io/badge/SvelteKit-3-FF3E00?style=flat-square&logo=svelte&logoColor=white)](https://svelte.dev)

![PWA](https://img.shields.io/badge/PWA-installable-5BCEFA?style=flat-square)
![Privacy](https://img.shields.io/badge/Privacy-100%25_local-F5A9B8?style=flat-square)
![Languages](https://img.shields.io/badge/Languages-FR_%7C_EN_%7C_DE-white?style=flat-square)

</div>

---

## Overview

**Chrysalide** is a web app that keeps everything about your transition in one place: your doses and stock, your blood tests against a target, your appointments and practitioners, a private journal, your goals and your progress photos. It installs like a native app and works offline.

Your data lives in your browser (IndexedDB) and nowhere else. There is no account, no server and no tracking.

> **Note:** Chrysalide is a notebook, not a medical device. The hormone targets it shows are reference ranges to read your results against, not advice. Your prescriber decides what is right for you.

---

## Quick Start

**1. Open [chrysalide.kushie.dev](https://chrysalide.kushie.dev)** and, if you like, [install it](#install) on your phone or computer

**2. Go through the first steps.** Every question is optional except one, and you can change everything later. Choose your path (feminizing, masculinizing, non-binary or undecided) if you want a target on your blood tests, and the pages you want to see in the menu

**3. Add a treatment, then tick your doses on Today**

```
Today  ->  tick a dose  ->  log a mood
Blood tests  ->  Add a test  ->  see it against your target
Settings  ->  Your data  ->  Export a file (do this now and then)
```

---

## Screenshots

<div align="center">

<img src="docs/readme-assets/screenshot-today.jpg" alt="Today: the day's doses, the last blood test against its target, the next appointment, stock and mood" width="800">

<img src="docs/readme-assets/screenshot-treatments.jpg" alt="Treatments: timeline, stock, and a day-by-day month calendar" width="800">

<img src="docs/readme-assets/screenshot-blood-tests.jpg" alt="Blood tests: values by marker, target band and evolution chart" width="800">

<img src="docs/readme-assets/screenshot-goals.jpg" alt="Goals: a stepwise path with the BLAHAJ progress indicator" width="800">

</div>

---

## Features

- **Today**: one page with the day's doses, the next appointment, the latest blood test against your target, your stock and a quick mood
- **Treatments**: doses, undo, stock estimate and restock, injection and patch zone rotation, missed-dose catch-up, and a day-by-day month calendar for each medication
- **Blood tests**: results by marker with hand-drawn evolution charts (keyboard and touch crosshair), a hematocrit safety threshold, and PDF or PNG export for your practitioner
- **Reference ranges** for the feminizing and masculinizing paths, and none at all when you have not chosen a path
- **Appointments and practitioners**: upcoming and past, reminders, things to prepare, and a directory with the people you see most
- **Journal**: mood, side effects and tags, with private entries that stay out of every summary and export
- **Goals**: stepwise paths with planned dates, pre-configured templates (HRT, surgeries, legal documents), and a BLAHAJ that fills up as you go
- **Progress**: measurements, photos that stay on your device, a before/after comparer, and an option to hide photos when someone might look at your screen
- **Resources and FAQ** on one searchable page
- **Your data, your call**: export a backup file with or without photos, import it back, or move to another device with a QR code. No server is involved
- **Your pages**: choose which pages the menu shows
- **Multilingual**: French, English and German, picked from your browser and switchable in Settings
- **Dark theme by default**, with a light theme and a setting to reduce animations

---

## Privacy

**Your medical data never leaves your device.**

- 100% local storage (IndexedDB), no account
- No server, no tracking, no third-party fonts at runtime
- Manual export and import for backups
- Open source, so you can check

Because the data lives in your browser, clearing your browser data erases it. Export a backup file from **Settings -> Your data** before you do, and now and then in between. Chrysalide reminds you while you have none.

---

## Install

Chrysalide is a **Progressive Web App**: it installs from the browser like a native app, without an app store.

Open **[chrysalide.kushie.dev](https://chrysalide.kushie.dev)**, then:

<details>
<summary><strong>iPhone / iPad (Safari)</strong></summary>

1. Open the link in **Safari** (not Chrome, not Firefox)
2. Tap the **Share** icon (square with an upward arrow)
3. Scroll down and tap **Add to Home Screen**, then **Add**

</details>

<details>
<summary><strong>Android (Chrome)</strong></summary>

1. Open the link in **Chrome**
2. Tap the menu **⋮**, then **Install app** or **Add to Home screen**
3. Confirm

</details>

<details>
<summary><strong>Computer (Chrome / Edge)</strong></summary>

1. Open the link in **Chrome** or **Edge**
2. Click the install icon in the address bar, then **Install**

</details>

<details>
<summary><strong>Firefox (desktop)</strong></summary>

Firefox does not install PWAs. Use the app in a tab, it works the same, offline included.

</details>

---

## Build from Source

```bash
git clone https://github.com/kushiemoon-dev/chrysalide.git
cd chrysalide
pnpm install
pnpm run dev
```

Open http://localhost:5173

| Command             | What it does                  |
| ------------------- | ----------------------------- |
| `pnpm run check`    | Types and Svelte diagnostics  |
| `pnpm run lint`     | ESLint                        |
| `pnpm run test:run` | Unit tests (Vitest)           |
| `pnpm run test:e2e` | End-to-end tests (Playwright) |
| `pnpm run build`    | Static build into `build/`    |

See [CONTRIBUTING.md](CONTRIBUTING.md) and [ARCHITECTURE.md](ARCHITECTURE.md) before opening a pull request.

### Tech stack

| Component | Technology                                               |
| --------- | -------------------------------------------------------- |
| Framework | SvelteKit 3 + Svelte 5, static adapter                   |
| Language  | TypeScript                                               |
| UI        | Tailwind CSS v4 + bits-ui, `@lucide/svelte` icons        |
| Fonts     | Bricolage Grotesque, Atkinson Hyperlegible (self-hosted) |
| Database  | Dexie.js (IndexedDB)                                     |
| Export    | jsPDF + modern-screenshot (PDF/PNG), qrcode (QR sync)    |
| i18n      | Built-in rune-based store, JSON messages (FR / EN / DE)  |
| Tests     | Vitest + Testing Library, Playwright (E2E)               |

---

## FAQ

**Is any of my data sent anywhere?**
No. It is stored in your browser and never leaves your device. There is no account and no server to send it to.

**Does it work offline?**
Yes, once you have opened it once. Your data is local, so nothing needs the network.

**How do I change phone or computer?**
Export a file from **Settings -> Your data** and import it on the other device, or use the QR export to move your data without a file.

**What happens if I clear my browser data?**
Your Chrysalide data goes with it. Keep a recent backup file.

**I do not see a target on my blood tests.**
Targets only show for the feminizing and masculinizing paths. Pick one in **Settings -> You**, or leave it empty if you would rather not have a target.

**Is this medical advice?**
No. See the [disclaimer](#disclaimer).

---

## Disclaimer

Chrysalide is a personal notebook. It does not give medical advice, does not replace a health professional, and the reference ranges it displays are for reading your own results, not for choosing a dose. Talk to your prescriber before changing anything. The software comes "as is", with no warranty of any kind.

---

<div align="center">

**MIT License** · [Releases](https://github.com/kushiemoon-dev/chrysalide/releases) · [Changelog](CHANGELOG.md) · [FLACidal](https://github.com/kushiemoon-dev/FLACidal) · [OpenDrop-VJ](https://github.com/kushiemoon-dev/OpenDrop-VJ)

Built with love for the trans community by [KushieMoon](https://github.com/kushiemoon-dev)

</div>

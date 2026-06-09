# ⌁ ULTRACODE — Command Center

**A solo builder's mission control.** One installable cockpit that sits *above* all your
projects — so nothing goes stale, you always know the next move, and every win is on the record.

Built for the way I actually work: several ventures in flight at once (a Discord bot, a finance
app, a trading bot, a PWA…), context-switching all day, and needing one screen that answers
**"what do I work on right now?"**

> Single-file PWA · no build step · no native modules · works offline · installable on phone & desktop.
> Tailwind (CDN) + Alpine.js + `localStorage`. Your data never leaves the browser.

---

## What it does

| Tab | What it's for |
|-----|----------------|
| **Mission** | The one screen for *now* — today's priorities, deep-work vs. goal, momentum streak, a 14-day deep-work sparkline, "needs attention" (stale ventures + open loops), and a one-click **standup generator** (copies a formatted update to your clipboard). |
| **Projects** | Portfolio of every venture as a card: status, **staleness health** (fresh → cold), next action, deep-work hours, and links to repo / live URL / local folder. Click any card for a detail drawer with its activity feed. |
| **Focus** | A deep-work timer with a phosphor ring. Pick a venture + intention + duration, go heads-down. **Focus mode** blurs everything but the clock. A soft chime when you hit the goal — overtime keeps counting. On finish, log what you shipped in one step. |
| **Log** | Append-only feed of **ships, decisions, and notes** — timestamped, per project. Your momentum receipts. |
| **Loops** | Open questions & pending decisions. Close them with a resolution so nothing rattles around in your head (resolutions auto-post to the log). |

### Nice touches
- **Pre-seeded with my real ventures** — one click loads DevVenture Bot, Finance Cockpit, Moomoo Crypto Bot, and Grand Horizon with their folders/links already filled in.
- **Momentum streak** — consecutive days with a ship or a logged session.
- **Keyboard shortcuts** — `1`–`5` jump between tabs, `f` starts a focus session.
- **Local-first** — everything in `localStorage`. Export / import a JSON backup anytime from Settings.
- **Resilient timer** — survives reloads; an active session resumes where it left off.

---

## Run it locally

```bash
node serve.js          # → http://localhost:4322
```

(Or open `index.html` directly — though a server is needed for the service worker / install.)

## Regenerate the app icons

```bash
node tools/make-icons.js   # writes icons/icon-192.png, icon-512.png, icon-maskable-512.png
```

Dependency-free — a pure-zlib PNG generator that draws the prompt-chevron mark with anti-aliasing.

---

## Install as an app

Open the live URL (or `localhost`) and:
- **iOS Safari** → Share → *Add to Home Screen*
- **Android Chrome** → menu → *Install app*
- **Desktop Chrome/Edge** → install icon in the address bar

It runs full-screen and works offline.

## Host free on GitHub Pages

This repo is Pages-ready (`.nojekyll` so the manifest + service worker serve verbatim).

1. Push to GitHub.
2. Repo **Settings → Pages → Source: "Deploy from a branch" → `main` → `/(root)` → Save**.
3. Live in ~1 min at `https://<user>.github.io/claude-ultracode/`, auto-redeploying on every push.

---

## Project layout

```
index.html              the whole app (UI + logic + styles)
manifest.webmanifest    PWA manifest
sw.js                   service worker (offline shell + CDN runtime cache)
serve.js                zero-dep local static server
tools/icon.svg          vector mark / favicon
tools/make-icons.js     pure-zlib PNG icon generator
icons/                  generated PNG icons
.nojekyll               serve files verbatim on GitHub Pages
```

Local-first. No accounts, no telemetry, no backend.

# Mythic Maths

A positive-care maths practice app (Multiplication, Division, Addition, and Subtraction) for children, built with parent-controlled custom quests, an interactive creature sanctuary, and diagnostic recall analytics.

## Features

- **Creature Sanctuary & Shop**:
  - Adopt and hatch mythical companions (**Ember Dragon**, **Breeze Gryphon**, **Starlight Unicorn**, and **Solar Phoenix**) through a 3-quest egg hatching sequence.
  - Unlock **Elemental Styles** (**Frost**, **Solar**, **Storm**, **Celestial**, **Prismatic**) by earning **Trophy Points** and building your companion's **Bond Level**.
  - Customise each habitat using three slide-out drawers:
    - **Treat Pantry**: Toss or hand-feed consumable treats in 3 bites to earn a **Well-Fed** bonus (+15 coins per quest) and discover each companion's secret **Favorite** treats.
    - **Toy Box**: Drag out **Ball Toys** (tossed with bounce physics for your companion to chase and bat around) and **Stick Toys** (waggled for your companion to track, or thrown for fetch).
    - **Decorations**: Free-place **Standing Decor** and **Floor Rugs** anywhere in the bottom 30% of the habitat, drape **Hanging Decor** across the top, and switch unlocked **Backdrops**; press and hold any placed decoration to drag, flip (`⇄`), or put it away.
  - Creatures wander the sanctuary with subtle perspective depth scaling, respond to tapping the ground, play with placed items, and celebrate a **Daily Treasure Chest** key ceremony with a 7-day coin streak.
  - Includes a **Fullscreen** toggle (locking to landscape on supported mobile browsers). Positive-care loop only — no hunger, decay, or penalties.
- **Practice Hub & Custom Quest Builder**:
  - Parents set a 4-digit PIN during onboarding and manage quests behind the PIN gate.
  - Configure Multiplication & Division (`1×`–`12×`) or Addition & Subtraction number-range bands (`Up to 10` through `Up to 10,000`), session length, per-question timers, question order (Smart Mix, Random Shuffle, or Sequential), visual helpers (Ten-Frame, Part-Whole, Dot-Array), and gentle retries.
  - Starter templates or build-from-scratch custom quests.
- **Trophies & Mastery Progress**:
  - Every fact progresses from **0★ Not Started** through **1★ Bronze**, **2★ Silver**, **3★ Gold**, **4★ Platinum**, and **5★ Diamond**.
  - Number-range bands and core tables (`2×`–`12×`) earn **Bronze** (`1 pt`) to **Diamond** (`5 pts`) trophies, tracked in the unified **Trophy Guide & Trophy Points** view (`/trophies`).
- **Parent Console**:
  - Filterable diagnostics (**All Practice**, **Timed**, **Untimed**, **Guided**), coverage summaries, 12×12 diagnostic heatmap, error pattern breakdown, speed trends, fatigue curve, and per-quest completion history.
  - Full local JSON export/import backup and data reset.
- **PWA, Customisable & Accessible**:
  - Installable as a Progressive Web App (`manifest.webmanifest` + `sw.js`) with guided install prompts during onboarding for mobile and desktop browsers.
  - Neutral Light and Dark themes, 12 child-chosen accent colours, procedural Web Audio sound effects with mute toggle, reduced-motion support, and full browser history routing.

## Tech Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Vitest + jsdom
- Local browser persistence (`localStorage`, encrypted profile envelope) + PWA Service Worker (`public/sw.js`)

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start the Vite dev server
- `npm test` — Run unit tests with Vitest (`vitest run`)
- `npm run build` — Typecheck (`tsc --noEmit`) and build for production (`vite build`)
- `npm run preview` — Preview the production build locally

## Project Structure

- `src/engine/` — Pure domain logic (mastery state machine, pet variants & bond levels, custom question picker, error classifier, economy, analytics)
- `src/storage/` — Storage adapter, encrypted `localStorage` persistence, and schema migrations
- `src/state/` — React Context + `useReducer` provider and browser history routing
- `src/screens/` — Onboarding, Sanctuary, Practice Hub, Custom Quest Builder, Active Practice, Session Summary, Parent Console, and PIN gate
- `src/components/` — Reusable UI, heatmaps, and parent diagnostic charts
- `src/pen/` — Interactive habitat diorama, hotspot layering, egg hatch tutorial, and trophy shelf
- `src/practice/` — Keypad/numpad, visual helpers, timer display, and quest cards
- `src/shop/` — Sanctuary shop drawer, item cards, placement preview modal, and elemental styles modal
- `src/tests/` — Vitest unit tests for engine and storage
- `public/` — Illustrated pet sprites, eggs, backgrounds, props, trophies, icons, `manifest.webmanifest`, and `sw.js`

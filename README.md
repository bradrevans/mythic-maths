# Mythic Maths

A positive-care maths practice app (Multiplication, Division, Addition, and Subtraction) for children, built with parent-controlled custom quests, a collectible creature sanctuary, and diagnostic recall analytics.

## Features

- **Creature Sanctuary & Shop**: Adopt a mythical companion (Ember Dragon, Breeze Gryphon, or Starlight Unicorn), customise its 9-layer vector SVG habitat, unlock new habitats, and play with interactive toys. Positive-care loop only — no hunger, decay, or penalties.
- **Practice Hub & Custom Quest Builder**:
  - Parents set a 4-digit PIN during onboarding and manage quests behind the PIN gate.
  - Configure exact first and second multipliers (`1×`–`12×`), direction scope, session length (question count, timed sprint, or endless), per-question timers (untimed, soft visual bar, or hard countdown), question order (Smart Mix, Random Shuffle, or Sequential), dot-array helpers, and gentle retries.
  - Starter templates or build-from-scratch custom quests, with a 12×12 preview grid on every quest card.
- **Trophies & 1★–5★ Progress Grid**:
  - Every multiplication fact progresses from **0★ Not Started** through **1★ Bronze**, **2★ Silver**, **3★ Gold**, **4★ Platinum**, and **5★ Diamond**.
  - Core tables (`2×`–`12×`) earn animated **Bronze**, **Silver**, **Gold**, **Platinum**, and **Diamond** trophies on the shelf.
- **Parent Console**:
  - Filterable diagnostics (**All Practice**, **Timed**, **Untimed**, **Guided (Helper Dots)**), 2×–12× coverage summary, 12×12 diagnostic heatmap, error pattern breakdown, speed trends, fatigue curve, and per-quest completion history.
  - Full local JSON export/import backup and data reset.
- **Customisable & Accessible**:
  - Neutral Light and Dark themes, 12 child-chosen accent colours, procedural Web Audio sound effects with mute toggle, reduced-motion support, and full browser history routing.

## Tech Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS
- Vitest + jsdom
- Local browser persistence (`localStorage`)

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

- `src/engine/` — Pure domain logic (mastery state machine, custom question picker, error classifier, economy, analytics)
- `src/storage/` — Storage adapter, `localStorage` persistence, and schema migrations
- `src/state/` — React Context + `useReducer` provider and browser history routing
- `src/screens/` — Onboarding, Sanctuary, Practice Hub, Custom Quest Builder, Active Practice, Session Summary, Parent Console, and PIN gate
- `src/components/` — Reusable UI, heatmaps, and parent diagnostic charts
- `src/pen/` — 9-layer habitat SVG diorama and animated trophy shelf
- `src/practice/` — Keypad/numpad, visual dot-array hints, timer display, and quest cards
- `src/shop/` — Sanctuary shop drawer and item cards
- `src/tests/` — Vitest unit tests for engine and storage

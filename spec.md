# Mythic Tables — MVP Master Product & Technical Specification

* **Document Version:** 1.0 (Custom-Only Parent-Controlled MVP)
* **Working Title:** Mythic Tables (configurable via app config)
* **Target Audience:** Primary school children aged 6–11 (Key Stage 1 and Key Stage 2), alongside parents and primary school teachers.
* **Core Premise:** A virtual mythical creature sanctuary for practising times tables. Inspired by the engagement loop of TT Rockstars, but replacing disposable rockstar avatar outfits with caring for mythical creatures (Dragon, Gryphon, Unicorn), decorating layered 2D habitat pens, triggering playful pet interactions, and unlocking new species over time—powered by a single configurable practice engine (**Custom Quest**) that puts parents in full control, backed by a dual-metric (accuracy + response latency) 12×12 heatmap and diagnostic console.
* **Design Mantra:** Purely positive, additive care loop. Pets never starve, become ill, lose hearts, or lose items when a child misses days. Away time simply means the creature naps peacefully and wakes excitedly on return.

---

# 1. Product Vision, Goals & Scope Control

## 1.1 Core Experience Loop

1. **Parent-Controlled Quest Launch (1–4 minutes):** The child taps one of up to 5 pinned **Saved Quests** on the Practice Hub (for example, "2× Warm-Up" set up by a parent) or an optional starter template, and plays with gentle visual feedback on mistakes.
2. **Immediate Reward & Feedback:** The child earns coins (tapered gently on already-mastered facts to discourage farming easy tables), sees 1–2 heatmap tiles shift warmer/brighter, and triggers a celebratory creature animation.
3. **Sanctuary Customisation:** The child spends coins in the Sanctuary Shop on toys, ground terrain, back decor, and feature structures for the creature's layered 2D pen. Tapping placed toys triggers playful creature reactions.
4. **Medium- & Long-Term Milestones:** Coins unlock Pen 2 (**750 coins**) and Pen 3 (**1,500 coins**) to adopt the remaining starter species, while practising full tables unlocks non-purchasable **Table Relics** (Silver for untimed steady mastery, Gold for timed fluency) and the **Crown of 144**.

## 1.2 MVP Goals (v1.0)

* Playable end-to-end as a responsive web application working smoothly on desktop keyboards, laptops, iPads/tablets, and budget school Chromebooks.
* All 3 starter mythical creatures implemented: **Ember Dragon**, **Breeze Gryphon**, and **Starlight Unicorn**—each paired with its own themed habitat pen (1 chosen free at onboarding; the other 2 unlocked with coins).
* **Single configurable practice mode: Custom Quest (`custom_practice`)**, giving parents full control over tables (1×–12×), max second factor (1–12), direction scope, session limit (question count, sprint duration, or endless), timer mode (untimed, soft visual ring, hard countdown, or global clock), question order (`smart_mix`, `random`, or `sequential`), pre-answer Helper Dots, retries, one-tap templates, and up to 5 pinned **Saved Quests**.
* **`lockCustomSetupBehindGate: true` by default** so parents control quest editing behind the Adult Gate (toggleable to `false` for older independent learners). Onboarding includes a quick **"Pick Quest #1"** step so the Practice Hub is never empty on launch.
* Pure, framework-agnostic domain engine (`src/engine/`) handling pool building, dynamic anti-repeat cooldown, rolling-window mastery classification, latency outlier capping, error-pattern classification, and coin calculations—with comprehensive Vitest unit tests.
* Dual-audience 12×12 heatmap: encouraging **Sticker Atlas** for children and an Okabe-Ito colour-blind-safe **Diagnostic Console** for parents/teachers (including a Guided/Helper filter toggle and a **2×–12× Coverage Summary**).
* Async `StorageAdapter` abstraction shipping with `LocalStorageAdapter` for zero-friction local MVP launch plus JSON backup/import/reset, alongside a PostgreSQL/SQLite-compatible relational SQL schema ready for backend sync.

## 1.3 Explicit Non-Goals & Deferred Phase 2 / 3 Roadmap

* **Excluded from v1.0 (Do NOT Build):**
  * Separate fixed-mode runners (`quick_60`, `smart_train`, `mtc_checkup`, `calm_untimed`, `division_inverse`) — all deferred to Phase 2 as preset wrappers over the same engine.
  * User accounts, authentication, OAuth, emails, passwords, or Stripe/payment billing (Phase 2).
  * Real-time multiplayer lobbies, PvP racing, chat, or public leaderboards with real names (protects UK GDPR and Age Appropriate Design Code compliance).
  * Heavy 3D WebGL runtimes (Three.js/Babylon.js) or physics engines (use layered SVGs + CSS transforms).
  * Punitive Tamagotchi mechanics (hunger bars, decay timers, sad/sick states, coin penalties).
  * External audio MP3 assets or third-party analytics/ad scripts (use optional synthesized Web Audio API chimes with mute toggle).
  * Multi-seat school classrooms and aggregate class heatmaps (SQL stubs documented only; no UI in v1.0).
* **Phase 2 Roadmap Note (Do NOT build now, keep schema compatible):** One-tap preset modes for Quick Snack Run (60s), Smart Train (1.5× adaptive), UK Year 4 MTC Check-Up (25 Qs, 6s hard timer, MTC weighting & readiness estimate), Calm Meadow, and Division Fact Families ($56 \div 8 = ?$), plus hosted backend sync and multi-child profiles. (Parents can already approximate a 25-question, 6s hard-timer check today using Custom Quest's *Tricky Tables* template or a Saved Quest.)

---

# 2. Recommended Tech Stack & Architecture Principles

## 2.1 Technology Specifications

| Architectural Layer | Selected Technology | Technical Justification |
| :--- | :--- | :--- |
| **UI & Build System** | React 18+, TypeScript (strict), Vite, Tailwind CSS | Fast bundling, strict compile-time type safety, utility-first CSS minimizing stylesheet payload on school networks. |
| **Domain Engine** | Pure TypeScript (`src/engine/`) | Framework-free domain logic with zero React, DOM, or hidden system clock dependencies; supports deterministic automated testing. |
| **State Management** | React Context + `useReducer` | Lightweight reactive state synchronized through the asynchronous `StorageAdapter` pattern, avoiding heavy external state stores. |
| **Graphics & Rendering** | Layered 2D SVG + CSS Transforms | Vector sharpness at arbitrary display resolutions, low memory overhead on budget mobile devices, adherence to `prefers-reduced-motion`. |
| **Sound Generation** | Web Audio API (`AudioContext`) | Procedural generation of organic chimes, woodblock clicks, and chord progressions with zero external asset loading latency. |
| **Automated Testing** | Vitest + React Testing Library | Blazing-fast test runner for pure domain math, error taxonomy edge cases, and keyboard/numpad input validation. |
| **Persistence Layer** | Asynchronous `StorageAdapter` | Clean abstraction wrapping `window.localStorage` with integrated JSON import/export routines; directly portable to relational REST/RPC backends. |

The `StorageAdapter` contracts rely exclusively on asynchronous Promise signatures (`loadProfile`, `saveProfile`, `recordAttempt`, `recordSession`, `getAttemptsForFact`, `getAllAttempts`, `exportJson`, `importJson`, `resetAllData`). Zero React, DOM, or hidden `Date.now()` dependencies are permitted in the domain engine; injecting `nowMs` ensures fully deterministic unit tests.

## 2.2 Complete Project Directory Structure

```text
mythic-tables/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
└── src/
    ├── audio/
    │   └── soundEngine.ts
    ├── components/
    │   ├── common/
    │   │   ├── AdultGateModal.tsx
    │   │   ├── Button.tsx
    │   │   └── Modal.tsx
    │   ├── heatmap/
    │   │   ├── DiagnosticHeatmap.tsx
    │   │   ├── HeatmapCellPopover.tsx
    │   │   └── StickerAtlas.tsx
    │   ├── parent/
    │   │   ├── CoverageSummaryCard.tsx
    │   │   ├── DiagnosticAnalyticsView.tsx
    │   │   ├── ErrorPatternSummary.tsx
    │   │   ├── FatigueCurveChart.tsx
    │   │   ├── ParentSettingsView.tsx
    │   │   └── SpeedTrendChart.tsx
    ├── pen/
    │   ├── HabitatDiorama.tsx
    │   ├── LayeredBackDecor.tsx
    │   ├── LayeredFeatureStructure.tsx
    │   ├── LayeredGroundTerrain.tsx
    │   ├── LayeredSkyBackdrop.tsx
    │   ├── MasteryRelicShelf.tsx
    │   ├── PetActorSvg.tsx
    │   └── ToyInteractiveSlot.tsx
    ├── practice/
    │   ├── KeypadNumpad.tsx
    │   ├── PracticeCard.tsx
    │   ├── QuestionPrompt.tsx
    │   ├── SavedQuestCard.tsx
    │   ├── StreakCounter.tsx
    │   ├── TimerPill.tsx
    │   └── VisualArrayHint.tsx
    ├── shop/
    │   ├── ItemCard.tsx
    │   ├── PenUnlockCard.tsx
    │   └── ShopDrawer.tsx
    ├── data/
    │   ├── constants.ts
    │   ├── creatures.ts
    │   ├── pens.ts
    │   ├── relics.ts
    │   ├── shopCatalog.ts
    │   └── starterTemplates.ts
    ├── engine/
    │   ├── analytics.ts
    │   ├── clock.ts
    │   ├── customPicker.ts
    │   ├── economy.ts
    │   ├── errorClassifier.ts
    │   ├── mastery.ts
    │   └── types.ts
    ├── screens/
    │   ├── ActivePracticeScreen.tsx
    │   ├── CustomPracticeSetupScreen.tsx
    │   ├── OnboardingScreen.tsx
    │   ├── ParentConsoleScreen.tsx
    │   ├── PracticeHubScreen.tsx
    │   ├── SanctuaryScreen.tsx
    │   └── SessionSummaryScreen.tsx
    ├── state/
    │   ├── SanctuaryContext.tsx
    │   └── SanctuaryProvider.tsx
    ├── storage/
    │   ├── LocalStorageAdapter.ts
    │   ├── StorageAdapter.ts
    │   └── migrations.ts
    └── tests/
        └── engine/
            ├── analytics.test.ts
            ├── customPicker.test.ts
            ├── economy.test.ts
            ├── errorClassifier.test.ts
            └── mastery.test.ts
```

*(Note: `questionPicker.ts`, `mtcGenerator.ts`, and `MtcReadinessCard.tsx` are intentionally omitted in v1.0 to keep the MVP strictly contained.)*

---

# 3. Mythical Creatures & Habitat Pens

## 3.1 Creature Roster

| Species ID | Display Name | Starter Pen ID | Palette (Hex Codes) | Idle Animations | Celebration Reaction | Toy Interaction Style |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `dragon` | **Ember Dragon** | `ember_nest` | Crimson `#D94E41`, Amber `#F4B860`, Cream `#FFF3DB` | Rhythmic chest expansion, gentle tail sway, blinking eyes. | Joyful vertical hop, harmless puff of golden stardust smoke. | Pounces enthusiastically toward floating sparks and warm cushions. |
| `gryphon` | **Breeze Gryphon** | `windspire_roost` | Tawny Gold `#C99A4E`, Crest White `#F7F9FC`, Teal `#3BA99C` | Feather ruffle, alert head tilt, wing stretch and tuck. | Low-altitude hovering wing-flap, musical chirp sparkle. | Swoops onto elevated timber perches and swishes feather wands. |
| `unicorn` | **Starlight Unicorn** | `starlight_glade` | Pearl White `#FAF7FF`, Mane `#A78BFA`/`#6EE7B7`, Horn `#FDE68A` | Flowing mane wave, glowing horn pulse, subtle hoof tap. | Playful rear and prance, curved trail of star sparkles. | Trots toward radiant crystal clusters and rolls celestial orbs. |

### Onboarding Flow (4 Quick Steps)

1. **Welcome:** Brief friendly intro explaining Mythic Tables (plus a discreet note inviting a parent to help pick Quest #1).
2. **Choose Companion:** Pick 1 complimentary starter creature (`dragon`, `gryphon`, or `unicorn`), automatically unlocking its paired pen.
3. **Name Companion:** Pick from safe preset names (*Spark, Pip, Pebble, Gust, Nimbus, Clover, Nova, Bramble, Zephyr, Luma*) or type a local nickname (alphanumeric/space filter, max 16 characters, basic profanity blocklist).
4. **Pick Quest #1:** Choose one starter template to save automatically as the first pinned Saved Quest (defaults to **First Steps** `[2, 5, 10]`, max second factor `10`, `8` Qs, Untimed—or tap "Parent: Customise First" to open the Adult Gate and configure immediately). Enter the Sanctuary with a gentle sparkle and pulsing CTA on **Practise**.

## 3.2 Habitat Pens & Unlock Progression

* **Starter Pen (0 coins):** Instantly unlocked corresponding to the companion chosen during initial onboarding (`ember_nest`, `windspire_roost`, or `starlight_glade`).
* **Pen 2 (750 coins):** The player selects either of the remaining two locked pens. Unlocking the pen immediately adopts and welcomes that associated mythical species, triggering the naming modal.
* **Pen 3 (1,500 coins):** Unlocks the final remaining starter pen, adopting the third creature.
* **Future Architectural Hooks (Post-MVP Roadmap):** Data records for `coral_lagoon` (Hippocamp companion, 3,000 coins) and `moonlit_tundra` (Frost Kitsune companion, 4,500 coins) are reserved in configuration constants to allow frictionless content expansions without altering schema structures.

## 3.3 Layered 2D Diorama Stack

All sanctuary pens are rendered into a standardized virtual coordinate space (`viewBox="0 0 1200 720"`). The SVG diorama renders strictly in bottom-to-top order across nine discrete visual planes:

```text
[Layer 8: ambient_fx]           -> Particle overlays: fireflies, floating blossoms, star dust
[Layer 7: foreground_prop]      -> Floor dressing: snack bowls, moss cushions, potted crystal ferns
[Layer 6: interactive_toy]      -> Tappable toy slot triggering 1.5s creature reaction animations
[Layer 5: pet_actor]            -> Animated creature SVG + optional Crown of 144 shimmering aura
[Layer 4: mastery_relic_shelf]  -> Floating plinth shelf holding unlocked Silver & Gold 2× through 12× Table Relics
[Layer 3: feature_structure]    -> Large architectural anchor: stone hearth, spire perch, starlight gazebo
[Layer 2: back_decor]           -> Midground scenic accents: stone runestones, banners, flower arches
[Layer 1: ground_terrain]       -> Structural terrain: volcanic shelf, mountain ledge, mossy glade
[Layer 0: sky_backdrop]         -> Base atmosphere: sky gradient, sun or twilight moon, distant clouds
```

## 3.4 Positive Care Loop

The sanctuary mechanics are explicitly additive. There are no deprivation meters, no hygiene timers, and no coin penalties for inactive days. Each creature maintains a **Cozy Level / Bond Heart** indicator that increases monotonically based on the cumulative number of unique decor items placed within its pen and the total number of practice questions completed while that creature is active. When a child returns to the application after an absence of 12 hours or more, the creature displays a gentle 2-second yawning-and-stretching animation alongside a celebratory welcome dialogue granting a daily return bonus (+15 coins, awarded at most once per local calendar day).

---

# 4. Shop System & Complete MVP Item Catalogue

## 4.1 Ownership & Placement Rules

All coins earned across any practice mode accumulate in a unified **Sanctuary Treasury**. Items marked with `scope: 'universal'` are acquired once and become permanently available across all unlocked pens simultaneously without repurchasing. Items designated `scope: 'pen_specific'` are restricted to their matching habitat pen. Each layer slot accommodates exactly one active item alongside a complimentary default asset.

## 4.2 Economy Pacing Targets (Tuned for Custom-Only Younger Learners)

* **Base Correct Answer (non-scaffolded, non-sequential):** 5 coins for facts in states `UNSEEN`, `NEEDS_PRACTICE`, `HESITANT`, or `STEADY_UNTIMED`; 3 coins for facts in state `FLUENT` (gentle taper discourages farming easy tables forever without paying 0).
* **Guided / Scaffolded Runs (`usedScaffolding` or `isSequential`):** Flat 3 coins per correct answer plus light streak bonuses (5→1, 10→2, 15+ every 5→3). No bounty multiplier or `firstFluentBonus`.
* **Completion Bonus (Bounded Custom Quests):** +20 flat coins when finishing a quest of $\ge 8$ questions or $\ge 60\text{s}$ duration with at least 1 correct answer (rewards finishing even if accuracy is modest!).
* **Typical Short Session Yields:** Beginner 8-question untimed/scaffolded quest (\~2 min): $8 \times 3 + 1 + 20 \approx$ **45 coins**; unscaffolded 8-question quest (\~2 min, no bounties): $8 \times 5 + 2 + 20 \approx$ **62 coins**; unscaffolded 12-question quest (\~3 min with 2–3 bounties): **\~85–115 coins**.
* **Unlock Cadence (at \~1–2 short quests per day):** Tier 1 toys (25–60 coins): After Quest #1; Tier 2 decor (95–280 coins): \~2–6 short quests (few days); Tier 3 feature structures (450–850 coins): \~1–2 weeks; Pen 2 (750 coins): \~12–17 short quests (\~1.5–2 weeks); Pen 3 (1,500 coins): \~24–34 short quests (\~3–5 weeks).

## 4.3 Complete MVP Item Catalogue (27 Entries)

| Item Identifier | Display Name | Scope | Slot Category | Tier | Price (Coins) | Interaction / Visual Effect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `toy_bouncy_orb` | Bouncy Sun-Orb | `universal` | `interactive_toy` | Tier 1 | 25 | Companion hops and swats a floating golden orb. |
| `toy_feather_wand` | Flutter Feather Wand | `universal` | `interactive_toy` | Tier 1 | 35 | Companion tracks a fluttering feather across an arc. |
| `prop_berry_bowl` | Starberry Snack Bowl | `universal` | `foreground_prop` | Tier 1 | 40 | Companion nibbles cheerfully with a small sparkle bounce. |
| `toy_bubble_bell` | Shimmer Bubble Bell | `universal` | `interactive_toy` | Tier 1 | 55 | Releases five floating translucent bubbles upward. |
| `prop_moss_cushion` | Plush Cloud Cushion | `universal` | `foreground_prop` | Tier 1 | 60 | Companion performs a cozy settling wiggle on tap. |
| `decor_fairy_lanterns` | Hanging Fairy Lanterns | `universal` | `back_decor` | Tier 2 | 95 | Overhead lanterns oscillate with a warm amber glow. |
| `prop_potted_ferns` | Crystal Potted Ferns | `universal` | `foreground_prop` | Tier 2 | 110 | Shimmering botanical ferns accent the diorama corners. |
| `fx_fireflies` | Golden Fireflies | `universal` | `ambient_fx` | Tier 2 | 130 | Drifting particle nodes with soft pulsing opacity. |
| `decor_flower_arch` | Wildflower Archway | `universal` | `back_decor` | Tier 2 | 160 | Braided floral archway framing the midground layer. |
| `fx_blossom_drift` | Pastel Blossom Petals | `universal` | `ambient_fx` | Tier 2 | 180 | Gentle diagonal drifting blossom petals across the pen. |
| `ground_stepping_stones` | Moonstone Path | `universal` | `ground_terrain` | Tier 2 | 210 | Polished iridescent pavers set across the terrain floor. |
| `sky_sunset_glow` | Amber Sunset Sky | `universal` | `sky_backdrop` | Tier 2 | 240 | Coral-to-gold radiant twilight gradient backdrop. |
| `sky_starry_twilight` | Starry Twilight Sky | `universal` | `sky_backdrop` | Tier 2 | 280 | Deep indigo atmospheric sky with twinkling distant stars. |
| `struct_woven_hammock` | Sky-Silk Hammock | `universal` | `feature_structure` | Tier 3 | 450 | Creature rests comfortably alongside an ornate woven hammock. |
| `struct_bubble_fountain` | Singing Spring Fountain | `universal` | `feature_structure` | Tier 3 | 620 | Cascading tiered basin with animated water highlights. |
| `struct_floating_pavilion` | Mythic Relic Gazebo | `universal` | `feature_structure` | Tier 3 | 850 | Carved pavilion shelter featuring polished marble columns. |
| `ember_toy_spark_gem` | Crackling Ember Gem | `ember_nest` | `interactive_toy` | Tier 1 | 50 | Emits harmless golden sparks and soft crackling tones. |
| `ember_decor_runestones` | Warm Basalt Runestones | `ember_nest` | `back_decor` | Tier 2 | 190 | Inscribed volcanic pillars pulsing with an inner magma glow. |
| `ember_struct_lava_hearth` | Cozy Hearth Alcove | `ember_nest` | `feature_structure` | Tier 3 | 720 | Natural vaulted stone furnace emitting cozy thermal rays. |
| `wind_toy_sky_chime` | Breeze Chime Ring | `windspire_roost` | `interactive_toy` | Tier 1 | 50 | Oscillates in the breeze while sounding a pentatonic chime. |
| `wind_decor_pennants` | Highland Cloud Banners | `windspire_roost` | `back_decor` | Tier 2 | 190 | Streamers fluttering steadily in the alpine crosswinds. |
| `wind_struct_stone_perch` | Spire Watchtower | `windspire_roost` | `feature_structure` | Tier 3 | 720 | Multi-level stone perch overlooking distant peaks. |
| `star_toy_moon_harp` | Floating Moon Harp | `starlight_glade` | `interactive_toy` | Tier 1 | 50 | Vibrates lightly to emit a soothing arpeggiated sparkle. |
| `star_decor_crystal_grove` | Singing Crystal Cluster | `starlight_glade` | `back_decor` | Tier 2 | 190 | Phosphorescent quartz clusters protruding from the lawn. |
| `star_struct_rainbow_bridge` | Dewdrop Rainbow Arch | `starlight_glade` | `feature_structure` | Tier 3 | 720 | Luminous curved crystal bridge crossing a shallow creek. |
| `unlock_pen_windspire` | Windspire Roost Permit | `universal` | `pen_unlock` | Special | 750 | Unlocks the highland pen and Breeze Gryphon. |
| `unlock_pen_starlight` | Starlight Glade Permit | `universal` | `pen_unlock` | Special | 1500 | Unlocks the celestial forest pen and Starlight Unicorn. |

*(Note: If the player picked Windspire Roost or Starlight Glade free at onboarding, the locked pen permits dynamically price the first locked pen at 750 coins and the second remaining locked pen at 1,500 coins.)*

## 4.4 Non-Purchasable Mastery Relics (Two-Tier Table Relics + Crown of 144)

* **Silver (Steady) Table Relic (`relic_table_N_silver` for $N = 2..12$):** Awarded once when Table $N$ ($\{N \times b \mid b \in [2, 12]\}$, 11 core directed facts) has $\ge 10$ facts in `STEADY_UNTIMED`, `HESITANT`, or `FLUENT`, AND `0` facts in `NEEDS_PRACTICE`. Displays a glowing silver crystal on the relic shelf and awards a one-time **+50 coin bonus**.
* **Gold (Fluent) Table Relic (`relic_table_N_gold` for $N = 2..12$):** Upgrades that table's shelf crystal to gold once $\{N \times b \mid b \in [2, 12]\}$ has $\ge 10$ facts in timed `FLUENT` AND `0` facts in `NEEDS_PRACTICE`. Awards a one-time **+50 coin bonus** (if a learner jumps straight to Gold without previously unlocking Silver, both unlock together and award +100 coins total).
* **Grand Trophy — Crown of 144 (`relic_crown_144`):** Reserved strictly for timed fluency across all 121 core facts ($2..12 \times 2..12$ all in `FLUENT`). Unlocks a shimmering golden crown and iridescent aura toggle usable on all three creatures.

---

# 5. Custom Quest Practice Mode & Gameplay Rules

## 5.1 Single-Engine Philosophy

Custom Quest (`custom_practice`) is the sole practice mode in v1.0. Rather than overwhelming families with four separate game modes, parents configure **exactly** what their child is ready for—or select a one-tap Starter Template—and pin up to **5 Saved Quests** onto the Practice Hub so the child simply taps a card and begins.

## 5.2 Configurable Parameters

| Parameter | Options | Default | Notes & Behaviour |
| :--- | :--- | :--- | :--- |
| `selectedTables` | Multi-select toggles from 1× to 12× | `[2, 5, 10]` | Requires $\ge 1$ table selected; supports isolating a single table (e.g. just 2×). |
| `maxSecondFactor` | Integer 1 to 12 (UI chips: `5`, `10`, `12`) | `10` (beginners; `12` full) | Stops a 6-year-old learning 2× from hitting $2 \times 12$ before ready. |
| `multiplierScope` | `both_directions` ($2\times4$ & $4\times2$) or `selected_as_first` ($2\times4$ only) | `selected_as_first` | `selected_as_first` keeps visual number patterns predictable on day one. |
| `sessionLimitType` | `questions`, `duration_seconds`, or `endless` | `questions` | Endless displays a gentle "Finish & Collect" button at all times. |
| `questionCount` | `5, 8, 10, 12, 15, 20, 25` | `8` | Hidden when `sessionLimitType` is not `'questions'`. |
| `durationSeconds` | `30, 60, 90, 120, 180` | `60` | Used when `sessionLimitType` is `'duration_seconds'`; auto-sets `timerMode` to `global_countdown`. |
| `timerMode` | `none`, `per_question_soft`, `per_question_hard`, `global_countdown` | `none` | UI disables invalid combinations (e.g. `global_countdown` unavailable in endless mode). |
| `perQuestionSeconds` | `4, 6, 8, 10, 15` | `10` | Displayed only when `per_question_soft` or `per_question_hard` is selected. |
| `questionOrder` | `smart_mix`, `random`, or `sequential` | `smart_mix` | `sequential` walks upward table by table (e.g. $2\times1, 2\times2, 2\times3...$) for first-time learners. |
| `showVisualHintBeforeAnswer` | Boolean ("Helper Dots") | `false` | Renders dot array ($\le 60$) or skip-counting strip ($> 60$) immediately with equation prompt. |
| `showVisualHintOnWrong` | Boolean | `true` | Shows dot array or skip-count visual remediation after an incorrect response. |
| `allowRetryOnWrong` | Boolean | `true` | Re-queues missed facts 2–3 turns later (capped at 1 retry per fact per session). |
| `bountiesEnabled` | Boolean | `true` | Automatically disabled when sequential or pre-answer hints active; caps at `min(3, floor(poolSize / 3))`. |
| `autoSubmitOverride` | `null` (inherit parent setting), `true`, or `false` | `null` | Helpful on touch tablets for younger learners with emerging motor control. |

## 5.3 One-Tap Starter Templates (`src/data/starterTemplates.ts`)

* **First Steps (KS1 Starter):** Tables `[2, 5, 10]`, max second factor `10`, `selected_as_first`, `8` questions, Untimed (`none`), `smart_mix`, Helper Dots Off, Wrong-Answer Hints On.
* **Building Up (Year 3):** Tables `[3, 4, 8]`, max second factor `12`, `both_directions`, `10` questions, Soft 10s ring, `smart_mix`.
* **Tricky Tables (Year 4 Prep):** Tables `[6, 7, 8, 9, 12]`, max second factor `12`, `both_directions`, `15` questions, Hard 6s timer, `smart_mix`.
* **Learn a New Table:** Single user-chosen table (e.g. 3×), max second factor `10`, `selected_as_first`, `10` questions, Untimed (`none`), `sequential`, Helper Dots On.
* **MTC-Style Sprint (25 Qs):** `[2..12]`, max second factor `12`, `both_directions`, `25` Qs, Hard 6s timer, `smart_mix`.
* **My Weak Spots:** Dynamically selects the 2–4 tables with the highest count of `NEEDS_PRACTICE` or `HESITANT` facts (`10` Qs, Soft 10s or Untimed).

## 5.4 Saved Quests & Default Parent Control

* **Saved Quests (`MAX_SAVED_PRESETS = 5`):** Parents give each quest a friendly label (max 24 chars, e.g. "2× Warm-Up"). Pinned Saved Quests render as large one-tap launch cards on the Practice Hub.
* **Parent Lock Default:** `lockCustomSetupBehindGate` defaults to **`true`**, putting the Custom Quest setup/edit/delete screen behind the Adult Gate. A second optional toggle `showTemplatesOnPracticeHub` (default `false` when locked, `true` when unlocked) lets parents decide whether the child only sees the pinned Saved Quests or can also pick from starter templates.

## 5.5 Wrong-Answer Remediation, Input Ergonomics & Latency Hygiene

* Zero coin deduction, zero red alarm screens, zero harsh buzzers.
* On wrong answer (or hard-timer expiry): gentle horizontal card wobble (200ms, 6px), soft low woodblock chime, displays correct equation (e.g. $7 \times 8 = 56$), optional dot array ($\le 60$) or skip-count strip ($> 60$) when `showVisualHintOnWrong` is true, and schedules up to 1 retry 2–3 turns later if `allowRetryOnWrong` is true.
* **Input:** Responsive 3×4 touch numpad (minimum 56×56px tap targets) + simultaneous physical keyboard input (`0–9`, `Backspace`, `Enter`), capped at 3 digits (max 144). Manual Enter/Go submit is default (`autoSubmitOnMatch: false` globally, overridable per quest).
* **Latency Hygiene:** Start `performance.now()` once the equation is interactive. If `document.visibilityState === 'hidden'` fires during an attempt, flag `wasInterrupted: true` (pause countdown timers, exclude from fluency latency). Clamp recorded effective latency to `MAX_LATENCY_MS = 12000` (12s).

---

# 6. Pure Domain Algorithms & Exact Math Specifications

## 6.1 Fact Identity & Directional Symmetry

Every multiplication equation is tracked as a directional key string `${a}x${b}`, where $a, b \in [1, 12]$ (144 total permutations). The default practice curriculum spans $a, b \in [2, 12]$ (121 core permutations). Directional symmetry is preserved: `4x9` and `9x4` maintain independent attempt histories to accurately diagnose asymmetric retrieval hesitation.

## 6.2 Rolling Window Mastery State Machine

**Window Eligibility:** Take the latest $N = \text{rollingWindowSize}$ (default `8`) attempts for directed fact $k$, sorted newest first, filtered to:

* `!wasInterrupted`
* `!usedScaffolding && !isSequential` (guided/sequential practice is logged for history and accuracy diagnostics via the Parent Console toggle, and earns coins, but does not move mastery cells or trigger false fluency).
* Both untimed (`isTimed === false`) and timed (`isTimed === true`) non-scaffolded attempts **are** included in this rolling window so untimed learners can legitimately advance from `UNSEEN` → `NEEDS_PRACTICE` → `STEADY_UNTIMED`.

```ts
accuracy = correctCount / totalAttempts
timeoutRate = timeoutCount / totalAttempts
timedCorrectLatencies = window
  .filter(a => a.isCorrect && a.isTimed && !a.wasInterrupted)
  .map(a => Math.min(a.latencyMs, 12000))
medianLatency = timedCorrectLatencies.length >= 2 ? median(timedCorrectLatencies) : null
```

### Deterministic Classification Cascade (evaluated in strict order)

1. **`UNSEEN`:** `totalAttempts < 3`
2. **`NEEDS_PRACTICE`:** `accuracy < 0.75 || timeoutRate > 0.34`
3. **`STEADY_UNTIMED`:** `accuracy >= 0.75 && timedCorrectLatencies.length < 2`
4. **`FLUENT`:** `totalAttempts >= 4 && accuracy >= 0.85 && medianLatency !== null && medianLatency <= fluencyThresholdMs`
5. **`HESITANT`:** Default fallback when `accuracy >= 0.75`, at least 2 timed correct latencies exist, but performance does not yet meet all criteria for `FLUENT`.

**Configurable `fluencyThresholdMs`:** Default `4000` ms (range `2500–8000` ms; Parent Console presets: `3500` Sharp Year 4, `4000` Balanced, `5500` Gentle KS1, `7500` SEND Supportive).

## 6.3 Custom Quest Picker (`src/engine/customPicker.ts`)

* **Pool Construction (`buildEligiblePool`):** Gathers permutations of $a \times b$ where $a \in \text{selectedTables}$ and $b \in [1..\text{maxSecondFactor}]$. If `multiplierScope === 'both_directions'`, also includes $b \times a$ (deduplicated).
* **Config Normalisation (`normalizeCustomConfig`):** Clamps `maxSecondFactor` to `1..12`, defaults `selectedTables` to `[2, 5, 10]` if empty, forces `timerMode = 'global_countdown'` when `sessionLimitType === 'duration_seconds'`, disallows `global_countdown` when `sessionLimitType !== 'duration_seconds'`, and forces `bountiesEnabled = false` when `questionOrder === 'sequential' || showVisualHintBeforeAnswer`.
* **Fluency Eligibility (`isCountsTowardFluency`):** Returns `true` strictly when `config.timerMode !== 'none' && config.questionOrder !== 'sequential' && config.showVisualHintBeforeAnswer === false`.
* **Dynamic Anti-Repeat Cooldown:** `cooldown = Math.min(3, Math.max(0, poolSize - 2))`. When `questionCount > poolSize`, cycle cleanly across freshly shuffled passes without deadlocking or hanging. Exclude commutative mirror pairs within the cooldown window whenever `poolSize > cooldown * 2`.
* **Question Ordering:** `sequential` walks systematically upward (table by table, 1 through `maxSecondFactor`). `random` uses a uniform shuffle respecting cooldown. `smart_mix` assigns priority weights (`NEEDS_PRACTICE: 10.0`, `HESITANT: 6.0`, `UNSEEN: 5.0`, `STEADY_UNTIMED: 4.0`, `FLUENT: 1.0 + Math.min(3.0, 0.2 * daysSinceLastPracticed)`), aiming for a 70% priority / 30% `FLUENT` split within the pool.
* **Bounty Assignment:** `0` when disabled, sequential, or scaffolded; otherwise tag up to `Math.min(3, Math.floor(poolSize / 3))` highest-priority facts in the session as `isBounty = true`.

## 6.4 Coin Calculation Specification

```ts
export function calculateCoinsEarned(params: {
  isCorrect: boolean;
  factStateBefore: FactState;
  factStateAfter: FactState;
  everFluentBefore: boolean;
  isBounty: boolean;
  newStreak: number;
  silverRelicNewlyEarned?: boolean;
  goldRelicNewlyEarned?: boolean;
  usedScaffolding?: boolean;
  isSequential?: boolean;
}): { earned: number; breakdown: Record<string, number> } {
  if (!params.isCorrect) {
    return {
      earned: 0,
      breakdown: { modeCoins: 0, streakBonus: 0, firstFluentBonus: 0, silverRelicBonus: 0, goldRelicBonus: 0 },
    };
  }

  // Guided/scaffolded runs grant flat 3 coins for encouragement without skewing economy
  if (params.usedScaffolding || params.isSequential) {
    let streakBonus = 0;
    if (params.newStreak === 5) streakBonus = 1;
    else if (params.newStreak === 10) streakBonus = 2;
    else if (params.newStreak >= 15 && params.newStreak % 5 === 0) streakBonus = 3;
    return {
      earned: 3 + streakBonus,
      breakdown: { modeCoins: 3, streakBonus, firstFluentBonus: 0, silverRelicBonus: 0, goldRelicBonus: 0 },
    };
  }

  const baseCoins = params.factStateBefore === 'FLUENT' ? 3 : 5;
  const bountyMultiplier = params.isBounty ? 2.0 : 1.0;
  const modeCoins = Math.round(baseCoins * bountyMultiplier);

  let streakBonus = 0;
  if (params.newStreak === 5) streakBonus = 2;
  else if (params.newStreak === 10) streakBonus = 5;
  else if (params.newStreak >= 15 && params.newStreak % 5 === 0) streakBonus = 10;

  const firstFluentBonus =
    params.factStateBefore !== 'FLUENT' &&
    params.factStateAfter === 'FLUENT' &&
    !params.everFluentBefore
      ? 15
      : 0;

  const silverRelicBonus = params.silverRelicNewlyEarned ? 50 : 0;
  const goldRelicBonus = params.goldRelicNewlyEarned ? 50 : 0;
  const earned = modeCoins + streakBonus + firstFluentBonus + silverRelicBonus + goldRelicBonus;

  return {
    earned,
    breakdown: {
      modeCoins,
      streakBonus,
      firstFluentBonus,
      silverRelicBonus,
      goldRelicBonus,
    },
  };
}

export function calculateSessionCompletionBonus(
  config: CustomPracticeConfig,
  totalAnswered: number,
  correctCount: number,
  elapsedSeconds: number
): number {
  if (correctCount < 1) return 0;
  if (config.sessionLimitType === 'questions' && totalAnswered >= 8) return 20;
  if (
    config.sessionLimitType === 'duration_seconds' &&
    config.durationSeconds >= 60 &&
    elapsedSeconds >= config.durationSeconds
  ) {
    return 20;
  }
  return 0;
}
```

## 6.5 Systematic Error Classification

Given factors `a` and `b`, an erroneous answer `given`, and expected product `correct = a * b`, evaluate in strict order (first match wins):

1. **`ADDITION_CONFUSION`:** `given === a + b` (e.g. answering 8 for $6 \times 2$).
2. **`OFF_BY_ONE_FACTOR`:** `given === a * (b - 1) || given === a * (b + 1) || given === (a - 1) * b || given === (a + 1) * b`.
3. **`DIGIT_REVERSAL`:** `correct >= 10 && given >= 10 && String(given) === String(correct).split('').reverse().join('')`.
4. **`TENS_PLACE_ERROR`:** `Math.abs(given - correct) === 10`.
5. **`CLASSIC_TRAP_NEIGHBOUR`:** `Math.abs(given - correct) <= 2`.
6. **`WRONG_MULTIPLE`:** `given > 0 && (given % a === 0 || given % b === 0)`.
7. **`OTHER`:** Fallback classification.

## 6.6 High-Value Diagnostic Analytics (Parent / Teacher Console)

* **Tables Coverage Summary (2×–12×):** Per-table horizontal stacked progress bars (`Unseen` / `Needs Practice` / `Steady Untimed` / `Hesitant` / `Fluent`), total `X / 121` core facts practised, Silver/Gold Relic status, and top 3–5 facts currently causing the most errors or slow answers.
* **Top Error Patterns:** Aggregates erroneous answers across the last 30 days (activates once $\ge 5$ total errors exist), with practical pedagogy tips.
* **Speed Trend Lines:** Weekly `medianCorrectLatencyMs` per table across an 8-week rolling window rendered via inline SVG sparklines.
* **Fatigue Curve:** Analyses sessions of $\ge 15$ questions across buckets `1–5`, `6–10`, `11–15`, and `16+`. Surfaces a gentle suggestion if accuracy drops $\ge 15$ percentage points in later stages.
* **Diagnostic Filter Toggle:** "Include Guided / Helper attempts" switch comparing cold timed recall vs scaffolded/sequential runs.
* **Data Portability & Reset:** Full JSON Export/Import and verified two-step reset modal behind the Adult Gate.

---

# 7. Data Models — TypeScript Interfaces & Relational SQL Schema

## 7.1 TypeScript Interfaces

```ts
export type SpeciesId = 'dragon' | 'gryphon' | 'unicorn';
export type PenId = 'ember_nest' | 'windspire_roost' | 'starlight_glade';
export type PracticeMode = 'custom_practice';
export type FactState = 'UNSEEN' | 'NEEDS_PRACTICE' | 'HESITANT' | 'STEADY_UNTIMED' | 'FLUENT';
export type ErrorPattern =
  | 'ADDITION_CONFUSION'
  | 'OFF_BY_ONE_FACTOR'
  | 'DIGIT_REVERSAL'
  | 'TENS_PLACE_ERROR'
  | 'CLASSIC_TRAP_NEIGHBOUR'
  | 'WRONG_MULTIPLE'
  | 'OTHER';

export type ShopSlot =
  | 'sky_backdrop'
  | 'ground_terrain'
  | 'back_decor'
  | 'feature_structure'
  | 'foreground_prop'
  | 'interactive_toy'
  | 'ambient_fx'
  | 'pen_unlock';

export interface ShopItem {
  id: string;
  displayName: string;
  slot: ShopSlot;
  scope: 'universal' | 'pen_specific';
  penId?: PenId;
  tier: 1 | 2 | 3 | 4;
  price: number;
  svgAssetId: string;
  description: string;
}

export interface EquippedSlots {
  sky_backdrop?: string;
  ground_terrain?: string;
  back_decor?: string;
  feature_structure?: string;
  foreground_prop?: string;
  interactive_toy?: string;
  ambient_fx?: string;
}

export interface OwnedPet {
  speciesId: SpeciesId;
  displayName: string;
  customName: string;
  bondLevel: number;
  totalQuestionsWithPet: number;
  adoptedAtTimestamp: number;
}

export interface OwnedPen {
  penId: PenId;
  unlocked: boolean;
  equippedSlots: EquippedSlots;
  cozyLevel: number;
}

export type CustomMultiplierScope = 'both_directions' | 'selected_as_first';
export type CustomSessionLimitType = 'questions' | 'duration_seconds' | 'endless';
export type CustomTimerMode = 'none' | 'per_question_soft' | 'per_question_hard' | 'global_countdown';
export type CustomQuestionOrder = 'smart_mix' | 'random' | 'sequential';

export interface CustomPracticeConfig {
  selectedTables: number[];
  maxSecondFactor: number;
  multiplierScope: CustomMultiplierScope;
  sessionLimitType: CustomSessionLimitType;
  questionCount: number;
  durationSeconds: number;
  timerMode: CustomTimerMode;
  perQuestionSeconds: number;
  questionOrder: CustomQuestionOrder;
  showVisualHintBeforeAnswer: boolean;
  showVisualHintOnWrong: boolean;
  allowRetryOnWrong: boolean;
  bountiesEnabled: boolean;
  autoSubmitOverride: boolean | null;
}

export interface SavedCustomPreset {
  id: string;
  name: string;
  createdAt: number;
  config: CustomPracticeConfig;
}

export interface AttemptRecord {
  id: string;
  sessionId: string;
  timestampMs: number;
  factorA: number;
  factorB: number;
  givenAnswer: number | null;
  correctAnswer: number;
  isCorrect: boolean;
  latencyMs: number;
  clampedLatencyMs: number;
  isTimed: boolean;
  wasInterrupted: boolean;
  isTimeout: boolean;
  mode: PracticeMode;
  errorPattern: ErrorPattern | null;
  isBounty: boolean;
  usedScaffolding?: boolean;
  isSequential?: boolean;
  customPresetId?: string;
}

export interface FactStatsSummary {
  factKey: string;
  state: FactState;
  rollingAccuracy: number;
  rollingMedianLatencyMs: number | null;
  totalAttemptsCount: number;
  lastPracticedTimestamp: number | null;
  everFluent: boolean;
}

export interface PracticeSession {
  id: string;
  startedAt: number;
  endedAt: number;
  mode: PracticeMode;
  petId: SpeciesId;
  totalQuestions: number;
  correctCount: number;
  coinsEarned: number;
  completionBonus: number;
  customConfigSnapshot?: CustomPracticeConfig;
}

export interface LearnerSettings {
  soundEnabled: boolean;
  reducedMotion: boolean;
  autoSubmitOnMatch: boolean;
  fluencyThresholdMs: number;
  rollingWindowSize: number;
  lockCustomSetupBehindGate: boolean; // default true in v1.0
  showTemplatesOnPracticeHub: boolean; // default false in v1.0
}

export interface LearnerProfile {
  schemaVersion: number; // 1
  profileId: string;
  coins: number;
  lifetimeCoinsEarned: number;
  activePetId: SpeciesId;
  activePenId: PenId;
  pets: Record<SpeciesId, OwnedPet>;
  pens: Record<PenId, OwnedPen>;
  unlockedItems: string[];
  earnedRelics: string[];
  savedCustomPresets: SavedCustomPreset[];
  settings: LearnerSettings;
  lastLoginDate: string;
}

export interface StorageAdapter {
  loadProfile(): Promise<LearnerProfile>;
  saveProfile(profile: LearnerProfile): Promise<void>;
  recordAttempt(attempt: AttemptRecord): Promise<void>;
  recordSession(session: PracticeSession): Promise<void>;
  getAttemptsForFact(factorA: number, factorB: number, limit: number): Promise<AttemptRecord[]>;
  getAllAttempts(sinceTimestamp?: number): Promise<AttemptRecord[]>;
  exportJson(): Promise<string>;
  importJson(jsonData: string): Promise<void>;
  resetAllData(): Promise<void>;
}
```

## 7.2 Relational SQL Schema (PostgreSQL / SQLite Compatible)

```sql
CREATE TABLE learners (
  id VARCHAR(64) PRIMARY KEY,
  schema_version INT NOT NULL DEFAULT 1,
  coins INT NOT NULL DEFAULT 0,
  lifetime_coins_earned INT NOT NULL DEFAULT 0,
  active_pet_id VARCHAR(32) NOT NULL DEFAULT 'dragon',
  active_pen_id VARCHAR(32) NOT NULL DEFAULT 'ember_nest',
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  auto_submit_on_match BOOLEAN NOT NULL DEFAULT FALSE,
  fluency_threshold_ms INT NOT NULL DEFAULT 4000,
  rolling_window_size INT NOT NULL DEFAULT 8,
  lock_custom_setup_behind_gate BOOLEAN NOT NULL DEFAULT TRUE,
  show_templates_on_practice_hub BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_date VARCHAR(10) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE pens (
  learner_id VARCHAR(64) REFERENCES learners(id) ON DELETE CASCADE,
  pen_id VARCHAR(32) NOT NULL,
  unlocked BOOLEAN NOT NULL DEFAULT FALSE,
  cozy_level INT NOT NULL DEFAULT 1,
  equipped_slots_json TEXT NOT NULL DEFAULT '{}',
  PRIMARY KEY (learner_id, pen_id)
);

CREATE TABLE pets (
  learner_id VARCHAR(64) REFERENCES learners(id) ON DELETE CASCADE,
  species_id VARCHAR(32) NOT NULL,
  custom_name VARCHAR(32) NOT NULL,
  bond_level INT NOT NULL DEFAULT 1,
  total_questions INT NOT NULL DEFAULT 0,
  adopted_at BIGINT NOT NULL,
  PRIMARY KEY (learner_id, species_id)
);

CREATE TABLE unlocked_items (
  learner_id VARCHAR(64) REFERENCES learners(id) ON DELETE CASCADE,
  item_id VARCHAR(64) NOT NULL,
  unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (learner_id, item_id)
);

CREATE TABLE earned_relics (
  learner_id VARCHAR(64) REFERENCES learners(id) ON DELETE CASCADE,
  relic_id VARCHAR(64) NOT NULL,
  earned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (learner_id, relic_id)
);

CREATE TABLE saved_custom_presets (
  id VARCHAR(64) PRIMARY KEY,
  learner_id VARCHAR(64) REFERENCES learners(id) ON DELETE CASCADE,
  name VARCHAR(32) NOT NULL,
  created_at BIGINT NOT NULL,
  config_json TEXT NOT NULL
);

CREATE TABLE practice_sessions (
  id VARCHAR(64) PRIMARY KEY,
  learner_id VARCHAR(64) REFERENCES learners(id) ON DELETE CASCADE,
  started_at BIGINT NOT NULL,
  ended_at BIGINT NOT NULL,
  mode VARCHAR(32) NOT NULL DEFAULT 'custom_practice',
  pet_id VARCHAR(32) NOT NULL,
  total_questions INT NOT NULL,
  correct_count INT NOT NULL,
  coins_earned INT NOT NULL,
  completion_bonus INT NOT NULL DEFAULT 0,
  custom_config_json TEXT
);

CREATE TABLE attempts (
  id VARCHAR(64) PRIMARY KEY,
  session_id VARCHAR(64) REFERENCES practice_sessions(id) ON DELETE CASCADE,
  learner_id VARCHAR(64) REFERENCES learners(id) ON DELETE CASCADE,
  timestamp_ms BIGINT NOT NULL,
  factor_a INT NOT NULL,
  factor_b INT NOT NULL,
  given_answer INT,
  correct_answer INT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  latency_ms INT NOT NULL,
  clamped_latency_ms INT NOT NULL,
  is_timed BOOLEAN NOT NULL,
  was_interrupted BOOLEAN NOT NULL DEFAULT FALSE,
  is_timeout BOOLEAN NOT NULL DEFAULT FALSE,
  mode VARCHAR(32) NOT NULL DEFAULT 'custom_practice',
  error_pattern VARCHAR(32),
  is_bounty BOOLEAN NOT NULL DEFAULT FALSE,
  used_scaffolding BOOLEAN NOT NULL DEFAULT FALSE,
  is_sequential BOOLEAN NOT NULL DEFAULT FALSE,
  custom_preset_id VARCHAR(64)
);

CREATE INDEX idx_attempts_fact_lookup ON attempts (learner_id, factor_a, factor_b, timestamp_ms DESC);
CREATE INDEX idx_attempts_session_lookup ON attempts (session_id);

CREATE TABLE fact_flags (
  learner_id VARCHAR(64) REFERENCES learners(id) ON DELETE CASCADE,
  fact_key VARCHAR(16) NOT NULL,
  ever_fluent BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (learner_id, fact_key)
);

-- Stubs for Phase 3 Multi-Seat Management
-- CREATE TABLE classrooms (id VARCHAR(64) PRIMARY KEY, teacher_user_id VARCHAR(64), name VARCHAR(64));
-- CREATE TABLE classroom_members (classroom_id VARCHAR(64), learner_id VARCHAR(64), PRIMARY KEY (classroom_id, learner_id));
-- CREATE TABLE focus_assignments (id VARCHAR(64) PRIMARY KEY, classroom_id VARCHAR(64), target_tables_json TEXT);
```

---

# 8. Screens, Navigation, Visual Design & Accessibility

## 8.1 Screen Map & Navigation Flow

* **Sanctuary:** Active pen layered 2D diorama, creature animations, cozy heart, toy tap interactions, quick switch across unlocked pens, soft preview for locked pens (750 / 1,500 coins).
* **Practise:** Pinned **Saved Quests** (up to 5 one-tap launch cards; Quest #1 created during onboarding). Optional Starter Templates strip if `showTemplatesOnPracticeHub === true`. "Edit / Create Quests" button (padlock icon when `lockCustomSetupBehindGate === true`, routing through Adult Gate → `CustomPracticeSetupScreen`).
* **Shop:** Live-preview drawer overlaying the active diorama, Universal vs This Pen vs New Pens tabs, tier filter chips.
* **Atlas:** Kid-friendly 12×12 Sticker Atlas + floating plinth shelf showcasing Silver/Gold Table Relics & Crown of 144.
* **Parents:** Discreet shield/gear icon top-right → Adult Gate (randomised two-step arithmetic prompt such as $14 \times 3 + 7 = ?$ or optional locally stored 4-digit PIN) → Parent Console (`CoverageSummaryCard`, `DiagnosticHeatmap` w/ expanded 144 vs collapsed symmetry toggle & Guided/Helper filter, Error Patterns, Speed Trends, Fatigue Curve, Quest Manager shortcut, Settings, JSON Export/Import/Reset).
* **Transient Screens:** `OnboardingScreen` (4 steps incl. Pick Quest #1), `CustomPracticeSetupScreen` (full configurator, live pool-size preview, Starter Templates, Save as Quest up to 5), `ActivePracticeScreen` (minimal focus view, Helper Dots when enabled, soft/hard timer pill, numpad + keyboard), `SessionSummaryScreen` (coin breakdown incl. +20 finish bonus, Silver/Gold relic celebration, heatmap tile upgrades, "Visit Shop" / "Play Again" / "Sanctuary").

## 8.2 Visual Design & Colour-Blind-Safe Heatmap Palettes

**App Base Palette:** Warm cream canvas `#FFFBF2`, crisp card background `#FFFFFF`, slate ink `#1F2937`, gold coins `#F59E0B`, emerald success `#10B981`, and gentle coral retry `#F97316`.

| State Identifier | Kid Sticker Atlas Style | Parent Diagnostic Console (Okabe-Ito) | Visual Accessibility Cue |
| :--- | :--- | :--- | :--- |
| `UNSEEN` | Light Grey `#F3F4F6`, dashed border `"—"` | Neutral Slate `#E5E7EB`, `"—"` | Empty dash symbol `"—"` |
| `NEEDS_PRACTICE` | Soft Peach `#FDE68A`, amber accent `#D97706`, spark/sprout | High-contrast Ochre `#E69F00` | Solid dot symbol |
| `HESITANT` | Sky Mist `#BFDBFE`, blue accent `#2563EB`, ripple/clock | Sky Blue `#56B4E9` | Clock / seedling icon |
| `STEADY_UNTIMED` | Turquoise `#A5F3FC`, cyan accent `#0891B2`, calm leaf | Hatched Bluish Green tint `#009E73` | Light hatched stripe |
| `FLUENT` | Vibrant Mint `#6EE7B7`, emerald `#059669`, star sparkle | Deep Bluish Green `#006B4E`, white text + latency label | Golden star stamp + latency label (e.g. `2.8s`) |

## 8.3 Accessibility, Performance & UK Privacy Safeguards

* **Touch Ergonomics:** Universal touch targets meet or exceed 48×48px across navigation elements, with numpad keys expanded to 56×56px for comfortable tablet usage.
* **Motion Sensitivities:** Honors `prefers-reduced-motion` media query and learner setting toggle by suppressing shake animations, floating particle layers, and rapid creature bounces.
* **Screen Reader Compatibility:** ARIA live regions (`aria-live="polite"`) announce new equation prompts and corrective remediation feedback without disruptive audio collisions.
* **Render Performance:** Reaction timers maintain isolated component state so ticking clocks never trigger full-tree re-renders of diorama SVG layers.
* **Storage Hygiene:** Local browser storage automatically summarizes attempts into compact rolling statistics, safely archiving raw attempts beyond 10,000 records to prevent quota exhaustion.
* **Child Privacy Compliance:** Zero third-party ad networks, zero external telemetry trackers, zero cookies, and zero email collection, ensuring full compliance with UK GDPR and the Age Appropriate Design Code.

---

# 9. Phased MVP Build Order & Unit Test Acceptance Criteria

## 9.1 Phased Build Milestones (v1.0)

* **Milestone 1 — Pure Domain Engine & Tests:** Implement `types.ts`, `clock.ts`, `mastery.ts`, `customPicker.ts`, `errorClassifier.ts`, `economy.ts`, `analytics.ts` with 100% test coverage in Vitest.
* **Milestone 2 — Storage & State Wiring:** Build `StorageAdapter.ts`, `LocalStorageAdapter.ts`, `migrations.ts` (`schemaVersion: 1`), `starterTemplates.ts`, `SanctuaryProvider.tsx`, JSON import/export routines, and `savedCustomPresets` management (max 5).
* **Milestone 3 — Custom Practice Loop:** Build `OnboardingScreen` (with Pick Quest #1), `PracticeHubScreen` (Saved Quests + optional templates + lock badge), `CustomPracticeSetupScreen`, `ActivePracticeScreen` (Helper Dots, dot arrays/skip-count strips, numpad + keyboard + `visibilitychange` pause), and `SessionSummaryScreen`.
* **Milestone 4 — Mythical Sanctuary & Shop:** Charming layered vector SVG art for Ember Dragon, Breeze Gryphon, and Starlight Unicorn + 9-layer dioramas, Shop live-preview drawer (25 items + dynamic 750/1,500 pen unlocks), Silver/Gold Table Relic plinth shelf + Crown of 144 aura.
* **Milestone 5 — Analytics, Heatmaps & Polish:** `StickerAtlas`, Adult Gate, Parent Console (`CoverageSummaryCard`, Okabe-Ito `DiagnosticHeatmap` w/ symmetry & Guided toggles, Error Patterns, 8-week SVG Speed Trends, Fatigue Curve, Settings, Export/Import/Reset), Web Audio chimes, and reduced-motion polish.

## 9.2 Automated Unit Test Checklist (Vitest Definition of Done)

* **`mastery.test.ts`:** Verifies `UNSEEN`, `NEEDS_PRACTICE`, `STEADY_UNTIMED` (non-scaffolded untimed counts toward accuracy), `FLUENT` ($\ge 4$ attempts, $\ge 85\%$, median latency $\le$ `fluencyThresholdMs`), `HESITANT` fallback, rolling window drops oldest at $N=8$, outlier median ignores single 11s spike, and verifies that `usedScaffolding` / `isSequential` / `wasInterrupted` records are excluded properly.
* **`customPicker.test.ts`:** Verifies `normalizeCustomConfig` invalid-combo fixing, `selected_as_first` vs `both_directions`, `maxSecondFactor` cap, sequential order + wrapping, small pool cooldown (`poolSize = 1..5`, zero deadlocks), `smart_mix` weighting & 70/30 fallback, bounty cap `min(3, floor(poolSize/3))` (0 when sequential/scaffolded), and `isCountsTowardFluency` truth table.
* **`economy.test.ts`:** Verifies base 5 vs 3 taper, 2× bounty, flat 3 on scaffolded/sequential, streak milestones (5, 10, 15, 20), `firstFluentBonus` (+15) fires strictly once (`everFluentBefore`), Silver Relic +50, Gold Relic +50 (and +100 on direct jump), +20 completion bonus threshold ($\ge 8$ Qs or $\ge 60\text{s}$ with $\ge 1$ correct), and zero coins on wrong/timeout.
* **`errorClassifier.test.ts`:** Tests all 7 categories including square facts ($6 \times 6$).
* **`analytics.test.ts`:** Verifies latency clamp (`45000ms` → `12000ms`), symmetry gap detection ($\ge 1500\text{ms}$), Guided filter toggling, error aggregation threshold ($\ge 5$), fatigue curve $\ge 15\text{pp}$ flag, and Coverage Summary counts.
* **Storage Persistence & Migrations:** Tests `LocalStorageAdapter` serialization, JSON export/import exact fidelity, and `schemaVersion` migration safety.

---

# 10. Copy-Paste AI Kickoff Prompt (v1.0)

```text
You are an expert full-stack TypeScript engineer building "Mythic Tables" (v1.0 Custom-Only Parent-Controlled MVP Specification).

Read the entire Mythic Tables MVP Master Product & Technical Specification v1.0 before generating code.

Follow this exact implementation plan:
1. Execute Milestone 1: Implement all pure domain files in src/engine/ (types.ts, clock.ts, mastery.ts, customPicker.ts, errorClassifier.ts, economy.ts, analytics.ts) and verify that 100% of unit tests in src/tests/engine/ pass under Vitest. Do NOT build questionPicker.ts or mtcGenerator.ts.
2. Execute Milestone 2: Implement src/storage/ (StorageAdapter.ts, LocalStorageAdapter.ts, migrations.ts with schemaVersion: 1) and src/data/starterTemplates.ts, with full JSON export/import, savedCustomPresets support (max 5), and React Context/useReducer state in src/state/.
3. Execute Milestone 3: Implement OnboardingScreen (4 steps with Pick Quest #1), PracticeHubScreen (pinned Saved Quests with lockCustomSetupBehindGate: true default and padlock icon), CustomPracticeSetupScreen (full configurator, Starter Templates, Save as Quest), ActivePracticeScreen (focus view, Helper Dots, keypad/numpad, soft/hard timers, visibilitychange listener), and SessionSummaryScreen (+20 completion bonus, relic celebrations).
4. Execute Milestone 4: Create real, beautiful vector SVG art for all 3 companions (Ember Dragon, Breeze Gryphon, Starlight Unicorn) and the 9-layer diorama stack in src/components/pen/. Implement Shop live-preview drawer (25 items + dynamic 750/1,500 pen unlocks), Silver/Gold Table Relics, and the Crown of 144. Do NOT use placeholder grey boxes.
5. Execute Milestone 5: Implement StickerAtlas.tsx, AdultGateModal.tsx, CoverageSummaryCard.tsx, DiagnosticHeatmap.tsx (Okabe-Ito colour-blind safe palette with Guided-run filter and symmetry toggle), and procedural Web Audio chimes with persistent mute toggle.

Requirements:
- Build ONLY custom_practice (do NOT build separate quick_60, smart_train, mtc_checkup, calm_untimed, or division_inverse runners or MtcReadinessCard.tsx).
- Default lockCustomSetupBehindGate to true.
- Ensure `tsc --noEmit`, `vitest run`, and `npm run build` succeed with zero errors.
- Adhere strictly to the positive-care loop (no penalties, hunger, or decay timers).
```
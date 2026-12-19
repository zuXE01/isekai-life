# Isekai Life — Plan 2: Activities, Mana & Schools

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Between taps the player spends 3 action points a year on a Train menu — grow mana (×3 as a small child), train stats, study magic and martial schools, pass mastery trials to climb a 7-step title ladder, learn techniques by circle, level their job, rest — and events can now offer choices that need mana or mastery.

**Architecture:** Plan 1's pure engine gains `training.ts` (formulas) and `actions.ts` (`availableActions` / `performAction`), both pure and seeded like the rest. Content gains `schools.json` and `techniques.json`. The save format goes to version 2 with a v1→v2 migration so existing saves keep working. The store gets an `act()` action; the UI gets a Train sheet, a mana bar, a mastery list and locked choices.

**Tech Stack:** unchanged — TypeScript (strict), React 19, Zustand, Zod 4, Vitest, tsx.

**Specs:** `docs/specs/2026-12-19-systems-design.md` (§6 activity menus + action points, §8 training growth) and `docs/specs/2026-12-19-power-systems.md` (§3 magic, §4 martial schools, §10 Train menu, §11 v1 scope). Read those sections. Plan 1 (`docs/superpowers/plans/2026-12-19-plan1-engine-core.md`) describes the code you are extending.

## Global Constraints

- All Plan 1 constraints still hold: engine purity (`src/engine/**` never imports React/Zustand/`window`/`localStorage`, never calls `Math.random`/`Date.now`); all randomness through `Rng` with `rngState` written back; stat clamps (str/mag/cha/luk 0–100, kar −100..100, health/happiness 0–100, gold ≥ 0); level budget ≤ 100; originality of every name and text.
- **Action points:** `ACTION_POINTS_PER_YEAR = 3`; reset to 3 by every `advanceYear` (also for 10-year taps); never below 0; no action while an event is pending or the life is over.
- **Mana:** new life `manaMax = 5 + floor(mag / 10)`, `mana = manaMax`; `advanceYear` refills `mana = manaMax`; `manaMax` capped at 999; `mana` clamps 0..manaMax.
- **Mana growth multiplier by age at the time of training:** `×3` for age < 7, `×2` for 7 ≤ age ≤ 12, `×1` after. Train Mana gain = `round((2 + floor(mag / 20)) × multiplier)`.
- **Stat training gain** (systems §8): `max(1, round((100 − stat) / 15))`.
- **Minimum ages:** Train Mana 1, Train Stat 4, Study magic school 5, Study martial school 6, Level Job needs a focus job, Rest 0.
- **Study progress gain:** `10 + floor(schoolStat / 5)`, progress capped at 100. Trial available only at progress 100 and rank < school `maxRank`. Trial check: `{ stat: school.stat, dc: 10 + rank × 10 }` (Plan 1 check formula). Success → rank + 1, progress 0. Failure → progress 50. Rank 0 = untrained.
- **Mastery titles** come from content, never code: magic `Apprentice, Adept, Expert, Master, Archmage, Paragon, Mythic`; martial `Novice, Student, Disciple, Master, Grandmaster, Paragon, Mythic` (power §3–§4). v1 caps (power §11): magic `maxRank 7`, martial `maxRank 5`.
- **Max circle** for a technique of school S: magic → `min(rank_S, 1 + floor(casterLevels / 5))` where `casterLevels` = Σ levels of the life's jobs with `caster: true`; martial → `rank_S`. Techniques with `circle ≤ maxCircle` are learned automatically (log `"You learned <Technique>."`).
- **Level Job gain:** `40 + floor(stats[job.primary] / 2)` xp through Plan 1's `gainXp`.
- **Rest:** health +10, happiness +5.
- `GameState.version` becomes `2`; `CURRENT_VERSION = 2`.

## Review Focus

1. **A Plan 1 (version 1) save already in the player's browser** — loads as version 2 with defaults filled in, keeps its open event card, and plays on. *(Task 1 test)*
2. **Spending actions at the edges** — 0 action points, an event pending, the life over, a trial at max rank, a study at progress 100: `performAction` throws a clear error, `availableActions` shows the action disabled with a reason, and the store never crashes. *(Task 4 + Task 7 tests)*
3. **A locked choice picked by index anyway** (old UI, the sim, a stale tap) — the engine refuses it; every event keeps at least one choice that is always available. *(Task 3 + Task 5 tests)*
4. **Long-lived races** — an elf's 10-year taps still give exactly 3 action points, and mana's ×3/×2 multiplier uses the age at the moment of training. *(Task 4 test)*
5. **A save from a newer version than the game knows** — not silently overwritten; the raw text is kept as a backup before a fresh game starts. *(Task 7 test)*

---

## File Structure

```
src/
  schemas/content.ts    + SchoolSchema, TechniqueSchema; Job.caster; Requires/Effects/Choice extensions
  schemas/state.ts      Life v2 fields; version 2
  engine/training.ts    NEW: formulas (multipliers, gains, trial dc, max circle, titles, learnTechniques)
  engine/actions.ts     NEW: ActionId, availableActions, performAction
  engine/conditions.ts  + minMastery, knowsTechnique, minMana; choiceBlockReason
  engine/effects.ts     + mana, manaMax effects
  engine/resolve.ts     refuses locked choices; spends manaCost
  engine/life.ts        new Life v2 fields
  engine/year.ts        AP + mana refill each tap
  content/schools.json techniques.json   NEW
  content/jobs.json     + caster flags
  content/events/*.json + ~12 school/mana events
  content/index.ts      loads schools + techniques
  platform/save.ts      CURRENT_VERSION 2, migration v1→v2, SaveStore.backup
  store/game.ts         act(action); newer-save backup
  ui/components/TrainSheet.tsx MasteryList.tsx   NEW
  ui/components/StatBars.tsx EventCard.tsx      mana bar; locked choices
  ui/screens/LifeScreen.tsx                      AP dots + Train button + mastery
tools/content-check.ts  school/technique refs; ≥1 open choice; tap-age reachability
tools/sim.ts            bot spends action points; mastery report
```

---

### Task 1: Version 2 schemas, migration and fixtures

**Files:** Modify `src/schemas/content.ts`, `src/schemas/state.ts`, `src/engine/types.ts`, `src/platform/save.ts`, `tests/helpers/fixtures.ts`; Tests `tests/schemas.test.ts`, `tests/platform/save.test.ts`

**Interfaces:**
- Produces (content):
  - `SchoolKind = 'magic' | 'martial'`
  - `School { id; name; kind: SchoolKind; stat: StatKey; maxRank: number /* 1..7 */; titles: string[] /* length 7, index 0 = rank 1 */; text: string }`
  - `Technique { id; name; school: string; circle: number /* 1..7 */; manaCost: number /* ≥ 0 */; text: string }`
  - `Job` gains `caster?: boolean` (default false).
  - `Requires` gains `minMastery?: Record<string, number>`, `knowsTechnique?: string[]`, `minMana?: number`.
  - `Effects` gains `mana?: number`, `manaMax?: number`.
  - `Choice` gains `requires?: Requires`, `manaCost?: number` (≥ 0).
  - `Content` gains `schools: School[]`, `techniques: Technique[]`.
- Produces (state): `Life` gains `actionPoints: int 0..3`, `mana: number ≥ 0`, `manaMax: int 0..999`, `mastery: Record<string, { rank: int 0..7; progress: int 0..100 }>`, `techniques: string[]`; refine `mana ≤ manaMax`. `GameState.version: 2`.
- Produces (save): `CURRENT_VERSION = 2`; `migrations[1]` maps a v1 state to v2 by adding `actionPoints: 3, manaMax: 5 + floor(stats.mag / 10), mana: manaMax, mastery: {}, techniques: []` and `version: 2`.
- Fixtures: `makeLife`, `makeContent`, `makeState` produce valid v2 data; `makeContent` includes one magic school `flame` (stat mag, maxRank 7, magic titles), one martial school `tempest` (stat str, maxRank 5, martial titles), techniques `ember_spark` (flame, circle 1, manaCost 3) and `gale_cut` (tempest, circle 1, manaCost 0); job `mage` (base, caster true, primary mag) alongside `swordsman`.

- [ ] **Step 1: Tests:** a v2 life parses; `mana > manaMax` fails; `actionPoints 4` fails; mastery rank 8 fails; a choice with `requires` + `manaCost` parses; **a v1 JSON save (a Plan 1 state with a pending event) → `deserialize` returns a v2 state with `actionPoints 3`, `mastery {}`, `manaMax = 5 + floor(mag/10)` and the same `pending[0]`**; existing schema/save tests updated to v2 still pass.
- [ ] **Step 2:** Run `npx vitest run tests/schemas.test.ts tests/platform/save.test.ts` → FAIL.
- [ ] **Step 3:** Implement schemas, migration, fixtures, and set the five v2 fields in `newGame` (`actionPoints: 3`, `manaMax = 5 + floor(mag / 10)`, `mana = manaMax`, `mastery: {}`, `techniques: []`) so every state stays schema-valid. Update any Plan 1 test that builds a v1 state by hand to use the fixtures.
- [ ] **Step 4:** Full suite → PASS.
- [ ] **Step 5: Commit** `feat(schemas): v2 state with mana, mastery and action points`.

### Task 2: Training formulas

**Files:** Create `src/engine/training.ts`; Test `tests/engine/training.test.ts`

**Interfaces:**
- Consumes: `Life`, `Content`, `School`, `Technique`, `gainXp` is NOT used here.
- Produces:
  ```ts
  const ACTION_POINTS_PER_YEAR = 3
  function manaMultiplier(age: number): 1 | 2 | 3
  function manaTrainGain(life: Life): number
  function statTrainGain(value: number): number
  function studyGain(life: Life, school: School): number
  function trialDc(rank: number): number
  function casterLevels(life: Life, content: Content): number
  function maxCircle(life: Life, school: School, content: Content): number
  function masteryTitle(school: School, rank: number): string | null   // null for rank 0
  function learnTechniques(life: Life, content: Content): { life: Life; logs: string[] }
  ```
  `learnTechniques` adds every technique (content order) whose `circle ≤ maxCircle(life, its school)` and that the life doesn't know yet.

- [ ] **Step 1: Tests:** `manaMultiplier(0)=3, (6)=3, (7)=2, (12)=2, (13)=1`; `manaTrainGain` with mag 40 at age 3 = 12, at age 20 = 4; `statTrainGain(10)=6, (95)=1, (100)=1`; `studyGain` with stat 42 = 18; `trialDc(0)=10, (4)=50`; magic `maxCircle` with rank 4 and no caster job = 1, with mage level 10 = 3, with mage level 15 = 4; martial `maxCircle` = rank; `masteryTitle(flame, 2) = 'Adept'`, `(flame, 0) = null`; `learnTechniques` learns `ember_spark` at flame rank 1, not twice, logs `"You learned Ember Spark."`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): training formulas`.

### Task 3: Conditions, effects and locked choices

**Files:** Modify `src/engine/conditions.ts`, `src/engine/effects.ts`, `src/engine/resolve.ts`; Tests `tests/engine/conditions.test.ts`, `tests/engine/effects.test.ts`, `tests/engine/resolve.test.ts`

**Interfaces:**
- Produces:
  - `meetsRequires` supports `minMastery` (every listed school's rank ≥ value; missing school = rank 0), `knowsTechnique` (all known), `minMana` (`mana ≥ value`).
  - `choiceBlockReason(life: Life, choice: Choice, content: Content): string | null` — null when the choice is available. Reasons, first failing wins: mana below `manaCost` → `"Needs <n> mana"`; unmet `minMastery` → `"Needs <School> <Title>"` (title for the required rank); unmet `knowsTechnique` → `"Needs <Technique>"`; any other unmet key → `"Locked"`.
  - `applyEffects` supports `mana` (clamped 0..manaMax) and `manaMax` (int, clamped 0..999; then `mana` clamped to the new max).
  - `resolveChoice` throws `Error('choice unavailable: <reason>')` when `choiceBlockReason` is non-null, and otherwise subtracts `manaCost` before applying the branch.

- [ ] **Step 1: Tests:** each new requires key true/false at its boundary; `choiceBlockReason` returns each reason string exactly (e.g. `"Needs 5 mana"`, `"Needs Flame Adept"`, `"Needs Ember Spark"`); `mana` effect −99 → 0; `manaMax −50` from 20 with mana 18 → manaMax 0, mana 0; **resolving a locked choice by index throws `choice unavailable` and leaves state untouched**; an available `manaCost 3` choice reduces mana by 3.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): mastery/mana conditions and locked choices`.

### Task 4: Actions

**Files:** Create `src/engine/actions.ts`; Modify `src/engine/life.ts`, `src/engine/year.ts`; Tests `tests/engine/actions.test.ts`, `tests/engine/year.test.ts`, `tests/engine/life.test.ts`

**Interfaces:**
- Consumes: Task 2 formulas, `rollCheck`, `gainXp`, `rngFromState`, `clamp`.
- Produces:
  ```ts
  type Action =
    | { type: 'train_mana' }
    | { type: 'train_stat'; stat: 'str' | 'mag' | 'cha' | 'luk' }
    | { type: 'study'; school: string }
    | { type: 'trial'; school: string }
    | { type: 'level_job' }
    | { type: 'rest' }
  interface ActionOption { action: Action; label: string; enabled: boolean; reason?: string }
  function availableActions(state: GameState, content: Content): ActionOption[]
  function performAction(state: GameState, content: Content, action: Action): { state: GameState; logs: string[] }
  ```
  - `availableActions` lists, in this order: Train Mana; Train Strength/Magic/Charm/Luck; one Study per school (content order); one Trial per school whose progress is 100; Level Job; Rest. Disabled reasons: `"No action points left"`, `"Too young"`, `"Finish the event first"`, `"Already at the top rank"`, `"No job yet"`, `"Life is over"`.
  - `performAction` throws `Error(reason)` for any disabled option; otherwise applies the Global Constraints formula, spends 1 action point, runs `learnTechniques` after study/trial/level_job, appends logs to `life.log` at the current age, writes `rngState` back (only `trial` draws from the RNG). Logs: train mana `"You trained your mana (+N max)."`; train stat `"You trained <Stat> (+N)."`; study `"You studied <School> (<progress>/100)."`; trial success `"You passed the trial: <School> <Title>!"`, failure `"You failed the <Title> trial. Not this time."`; rest `"You rested."`.
  - (`newGame` already sets the v2 fields from Task 1.) `advanceYear` sets `actionPoints = 3` and `mana = manaMax` at the start of every tap.

- [ ] **Step 1: Tests:** baby (age 2, mag 40) train_mana → manaMax +12, AP 3→2; age 20 → +4; train_stat str 10 → 16; study at age 4 disabled `"Too young"` and `performAction` throws `Too young`; study progress accumulates and caps at 100; trial appears only at progress 100; trial success (mag 100 at rank 0 always passes unless the natural roll is 1–5 — pick a seed whose first `d100()` is above 5 and say which) → rank 1, progress 0, learns `ember_spark`; trial at martial rank 5 (maxRank 5) → disabled `"Already at the top rank"`; **AP 0 → every action disabled `"No action points left"`**; **pending event → disabled `"Finish the event first"`**; dead → `"Life is over"`; **an elf at age 30 after `advanceYear` has AP 3 and mana = manaMax**; `newGame` life has AP 3, `mana === manaMax === 5 + floor(mag/10)`, `mastery {}`; same state + same action → identical result.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(engine): train menu actions`.

### Task 5: Content — schools, techniques, events, checker

**Files:** Create `src/content/schools.json`, `src/content/techniques.json`; Modify `src/content/jobs.json`, `src/content/events/*.json`, `src/content/index.ts`, `tools/content-check.ts`; Test `tests/content.test.ts`

**Interfaces:**
- Produces: `loadContent()` returns `schools` and `techniques`; `checkContent` gains the rules below.

**Content (all names ours; nothing from the reference series):**
- Schools (power §3–§4, v1 §11): magic **Flame, Tide, Gale, Stone, Radiance, Umbral** (stat mag, maxRank 7, magic titles); martial **Tempest School** (str), **Still Water School** (cha), **Serpent School** (luk) (maxRank 5, martial titles). Each has a one-line `text` in the power doc's spirit.
- Techniques: per magic school at least one per circle 1–7 (≥ 42), per martial school at least one per tier 1–5 (≥ 15). manaCost: magic `circle × 3`, martial 0. One-sentence `text` each.
- Jobs: `caster: true` on **Mage, Cleric, Bard** only.
- Events: ≥ 12 new, using the new keys: a reincarnator mana hint at age 1–4 that sets a flag and nudges toward Train Mana; magic academy entrance (teen, `minMastery`); dojo challenge per martial school; at least 4 events with a choice using `manaCost` and/or `knowsTechnique`; at least 2 events with `minMastery` choices. Every new event keeps ≥ 1 choice with no `requires` and no `manaCost`.

**Checker rules (new):** every school referenced in `minMastery` exists; every `knowsTechnique` id exists; every technique's `school` exists and `circle ≤ school.maxRank`; each school has exactly 7 titles; **every event has ≥ 1 choice with no `requires` and `manaCost` 0 or absent**; **reachability uses real tap ages** — an event is reachable iff some race visits an age inside its `ageRange`, walking ages with `yearsPerTap` from 0 up to `lifespan × 1.1` (ageless: 500) (deferred minor from Plan 1).

- [ ] **Step 1: Tests:** `checkContent(loadContent())` is `[]`; counts (9 schools, ≥ 57 techniques, 3 caster jobs, ≥ 63 events); a fixture event whose only choice needs mana → error naming the event; a fixture elf-only event with `ageRange [21, 29]` → unreachable error; a technique with circle 6 in a maxRank-5 school → error.
- [ ] **Step 2:** FAIL. **Step 3:** Write content, loader, checker. **Step 4:** PASS; `npm run content:check` exits 0.
- [ ] **Step 5: Commit** `feat(content): schools, techniques and training events`.

### Task 6: Simulator spends action points

**Files:** Modify `tools/sim.ts`; Test `tests/sim.test.ts`

**Interfaces:**
- Consumes: `availableActions`, `performAction`, `choiceBlockReason`.
- Produces: `SimReport` gains `mastery: { medianTopRank: number; reachedRank3Pct: number }` and `medianManaMax: number`. Bot: before each `advanceYear`, while any action is enabled, perform a random enabled one; when resolving an event, pick a random **available** choice.

- [ ] **Step 1: Tests:** 200 lives: no throws, no `stuck`, `taps.max ≤ 120`, `reachedRank3Pct > 0`, `medianManaMax > 10`, determinism. Existing assertions kept.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Run `npm run sim -- --lives 10000 --seed 1`; put the table in the report and commit message.
- [ ] **Step 5: Commit** `feat(tools): sim spends action points`.

### Task 7: Store actions and newer-save backup

**Files:** Modify `src/store/game.ts`, `src/platform/save.ts`; Tests `tests/store/game.test.ts`, `tests/platform/save.test.ts`

**Interfaces:**
- Produces:
  - `GameStoreState.act(action: Action): Promise<void>` — no-op unless `status === 'playing'`; a throwing `performAction` is a no-op; otherwise commit + autosave.
  - `SaveStore.backup(raw: string): Promise<void>` — local store writes key `'isekai-life/save-backup'` (never throws); memory store keeps it in a `backups: string[]` field for tests.
  - `saveVersion(raw: string | null): number | null` exported from `save.ts` (the version field if readable, else null).
  - `init()`: if `deserialize` returns null **and** `saveVersion(raw) > CURRENT_VERSION`, call `save.backup(raw)` before starting a new game.

- [ ] **Step 1: Tests:** `act({type:'rest'})` reduces AP and autosaves (reload sees it); `act` with AP 0 is a no-op; `act` while an event is pending is a no-op; **a raw save with `version: 99` → backup holds the raw text and a new game starts**; a v1 save loads through the store and plays (`ageUp` works).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(store): train actions and newer-save backup`.

### Task 8: Train sheet, mana, mastery and locked choices in the UI

**Files:** Create `src/ui/components/TrainSheet.tsx`, `src/ui/components/MasteryList.tsx`; Modify `src/ui/components/StatBars.tsx`, `src/ui/components/EventCard.tsx`, `src/ui/screens/LifeScreen.tsx`, `src/ui/App.tsx`, `src/ui/base.css`; Test `tests/ui/app.test.tsx`

**Interfaces:**
- Consumes: `availableActions`, `choiceBlockReason`, `masteryTitle`, store `act`.

UI (plain styling; the visual design system is Plan 7):
- **StatBars:** a Mana bar showing `mana / manaMax`.
- **LifeScreen footer:** action-point dots (`●●○`, `aria-label="Action points: 2 of 3"`) and a **Train** button beside **Age +1**; Train is disabled while an event is pending.
- **TrainSheet:** a bottom sheet (`role="dialog"`, closable) listing `availableActions` grouped as Mana · Stats · Schools · Trials · Job · Rest; disabled options show their reason; tapping an enabled one calls `act` and keeps the sheet open (AP dots update).
- **MasteryList:** under the stats, one line per school with rank ≥ 1: `"<School> — <Title> (<progress>/100)"`, plus known technique count.
- **EventCard:** locked choices render disabled with the reason after the label, e.g. `"Cast a fireball — Needs 6 mana"`.
- Use `100dvh` for the screen height (Plan 1 deferred minor).

- [ ] **Step 1: Tests** (memory store, fixed seed): Train opens the sheet; Rest lowers the AP dots' label from 3 to 2; with 0 AP the options are disabled with `"No action points left"`; after ageUp the dots show 3; a pending event with a locked choice shows it disabled with its reason and clicking it does nothing; a mastery line appears after a passed trial (drive via store `act` with a state built from fixtures).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS; `npm run build` passes.
- [ ] **Step 5:** Browser check at 375×812: train mana as a baby, study until a trial, pass it, see the title and a learned technique, meet a locked choice, reload mid-sheet and mid-event.
- [ ] **Step 6: Commit** `feat(ui): train sheet, mana and mastery`.

---

## Not in this plan

Duels and the Tempest > Serpent > Still Water > Tempest matchup (Plan 3, with guild fights and dungeons, where `power` uses best circle and school bonus); Bulwark, Binding and Mind schools, circles 8–10 and Grand Rites (Plan 5); Silent Casting effects beyond its existing skill text (Plan 5); balance tuning beyond keeping the sim green (Plan 6).

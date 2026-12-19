# Isekai Life — Plan 1: Engine Core + Playable Life Loop

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A browser-playable life from rebirth to death: tap Age +1, answer event cards, awaken a job at 12, die, see your ending, start again — with saves, a content checker and a headless life simulator.

**Architecture:** A pure TypeScript engine (no React, no DOM, no `Math.random`) takes `GameState` + `Content` + a seeded RNG and returns a new `GameState`. Content is JSON validated by Zod. A Zustand store wraps the engine for a thin React UI and autosaves through a `SaveStore` interface.

**Tech Stack:** TypeScript (strict), Vite, React 19, Zustand, Zod, Vitest, @testing-library/react, tsx (for tools).

**Specs:** `docs/specs/2026-12-19-systems-design.md` (§4–§8, §13, §16–§19) and `docs/specs/2026-12-19-power-systems.md` (§1 races, §2 jobs, §5 skill tiers). Read both.

## Global Constraints

- Project root: `C:\Users\Aaron\Desktop\isekai-life`. Package manager: npm.
- Engine files in `src/engine/` must not import React, Zustand, `window`, `localStorage`, or call `Math.random` / `Date.now`.
- All randomness flows through `Rng` (Task 2); the RNG state is stored in `GameState.rngState` so a save + reload continues identically.
- Stats `str, mag, cha, luk` clamp to 0–100; `kar` clamps to −100..100; `health`, `happiness` clamp to 0–100; `gold` floors at 0.
- Check formula (systems §8): `roll = d100 + stat + floor(luk / 10) + bonus`; success iff `roll >= dc + 50`; natural d100 96–100 always succeeds, 1–5 always fails.
- Level budget (power §2): character level = `raceLevels + Σ job levels` ≤ 100; base job max 15, advanced 10, apex 5.
- Originality: every name in content is ours — no names, terms or text from BitLife, Overlord, Mushoku Tensei, Tensura or Lord of the Mysteries.
- `GameState.version` starts at `1`.

## Review Focus

1. **A year with no eligible events** — the year passes with one quiet log line ("A quiet year passes."), no crash, no empty modal. *(Task 6 test)*
2. **Stat effects that overshoot bounds** (e.g. `kar −150`, `health +500`) — values clamp per Global Constraints. *(Task 5 test)*
3. **Corrupted or older save in storage** — the game starts fresh (or migrates) and never shows a blank screen. *(Task 11 test)*
4. **Reloading while an event card is open** — the same card is still waiting after reload, and its outcome is identical (RNG state saved). *(Task 11 test)*
5. **A chained event that is no longer eligible when it comes due** (requirements unmet, or character dead) — dropped silently, never shown. *(Task 7 test)*

---

## File Structure

```
isekai-life/
  package.json  tsconfig.json  vite.config.ts  index.html
  src/
    engine/
      rng.ts          seeded PRNG
      types.ts        TS types inferred from schemas (re-export)
      checks.ts       stat checks
      conditions.ts   meetsRequires
      effects.ts      applyEffects, clamping, xp/levels
      events.ts       pickEvents
      resolve.ts      resolveChoice
      life.ts         newGame, createLife
      year.ts         advanceYear, milestones (awakening), yearsPerTap
      death.ts        checkDeath, pickEnding, finishLife
    schemas/
      content.ts      Zod: GameEvent, Race, Job, Skill, Ending, NameLists
      state.ts        Zod: Life, Meta, GameState
    content/
      index.ts        loadContent(): Content
      races.json jobs.json skills.json endings.json names.json
      events/childhood.json events/teen.json events/adult.json events/elder.json
    platform/save.ts  SaveStore, localSaveStore, serialize, deserialize, migrate
    store/game.ts     Zustand store
    ui/               App.tsx, screens/*, components/*, base.css
  tools/
    content-check.ts
    sim.ts
  tests/              mirrors src/ (engine/*.test.ts, platform, store, ui)
```

---

### Task 1: Scaffold the project

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/ui/App.tsx`, `.gitignore`
- Test: `tests/smoke.test.ts`

**Interfaces:**
- Produces: npm scripts `dev`, `build`, `test`, `content:check` (`tsx tools/content-check.ts`), `sim` (`tsx tools/sim.ts`).

- [ ] **Step 1:** `git init` in the project root (docs already exist there). Scaffold with `npm create vite@latest . -- --template react-ts` (keep existing `docs/`), then `npm i zustand zod` and `npm i -D vitest @testing-library/react @testing-library/jest-dom jsdom tsx`.
- [ ] **Step 2:** Set `"strict": true` and `"resolveJsonModule": true` in `tsconfig.json`; configure Vitest in `vite.config.ts` with `environment: 'jsdom'` for `tests/ui/**` and `node` elsewhere (`environmentMatchGlobs`). Add the npm scripts above. `vite --host` for `dev` so a phone on the same Wi-Fi can open it.
- [ ] **Step 3: Write `tests/smoke.test.ts`:** `expect(1 + 1).toBe(2)`.
- [ ] **Step 4:** Run `npm test` → PASS. Run `npm run build` → exits 0.
- [ ] **Step 5: Commit** `chore: scaffold vite react ts project`.

### Task 2: Seeded RNG

**Files:** Create `src/engine/rng.ts`; Test `tests/engine/rng.test.ts`

**Interfaces:**
- Produces:
  ```ts
  interface Rng { next(): number /* [0,1) */; int(min: number, max: number): number /* inclusive */;
    d100(): number /* 1..100 */; chance(p: number): boolean;
    pickWeighted<T>(items: { item: T; weight: number }[]): T | undefined; state(): number }
  function createRng(seed: number): Rng      // mulberry32
  function rngFromState(state: number): Rng  // resume
  ```

- [ ] **Step 1: Tests:** `same seed → same 20 values`; `rngFromState(r.state())` continues the identical sequence; `d100` over 10 000 draws stays within 1..100 and hits both 1 and 100; `pickWeighted` with weights `[0, 5]` never returns the first item; `pickWeighted([])` returns `undefined`.
- [ ] **Step 2:** Run `npx vitest run tests/engine/rng.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement mulberry32 (`state` is the 32-bit internal counter).
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(engine): seeded rng`.

### Task 3: Schemas and types

**Files:** Create `src/schemas/content.ts`, `src/schemas/state.ts`, `src/engine/types.ts`; Test `tests/schemas.test.ts`

**Interfaces:**
- Produces (Zod schemas + `z.infer` types, re-exported from `engine/types.ts`):
  - `StatKey = 'str'|'mag'|'cha'|'luk'|'kar'`
  - `Check { stat: StatKey; dc: number; bonus?: number }`
  - `Requires { minStat?: Partial<Record<StatKey,number>>; maxStat?: same; race?: string[]; raceFamily?: ('kin'|'beastblood'|'monstrous')[]; job?: string[]; noJob?: boolean; flag?: string[]; notFlag?: string[]; familyTier?: FamilyTier[]; hasSkill?: string[]; cheatSkill?: string[] }`
  - `Effects { str?, mag?, cha?, luk?, kar?, health?, happiness?, gold?, xp?: number; flag?: Record<string, boolean|number>; addSkill?: string; chainEvent?: { id: string; inYears: number }; death?: { cause: string }; unlockEnding?: string }`
  - `Outcome { chance: number; effects: Effects; log?: string }`
  - `Choice { label: string; check?: Check; success?: { effects: Effects; log?: string }; failure?: { effects: Effects; log?: string }; outcomes?: Outcome[] }` — refine: exactly one of `check`(+success/failure) or `outcomes`.
  - `GameEvent { id; title; text; ageRange: [number, number]; weight: number; once?: boolean; cooldown?: number; chainOnly?: boolean; tags?: string[]; requires?: Requires; choices: Choice[] (min 1) }`
  - `Race { id; name; family; lifespan; raceLevels; statMods: Partial<Record<StatKey,number>>; weight: number }`
  - `Job { id; name; tier: 'base'|'advanced'|'apex'; maxLevel: 15|10|5; primary: StatKey; kind: 'combat'|'life'; requires?: Requires; awakenable: boolean }`
  - `Skill { id; name; tier: 'common'|'extra'|'unique'|'sovereign'; text; cheat: boolean; rarity?: 'common'|'rare'|'epic'|'legendary' }`
  - `Ending { id; title; text; priority: number; requires?: Requires & { minAge?: number; maxAge?: number; deathCause?: string[] } }`
  - `NameLists { given: { m: string[]; f: string[] }; kingdoms: string[]; earthDeaths: { id: string; text: string; flag: string }[] }`
  - `Content { events: GameEvent[]; eventsById: Map<string, GameEvent>; races; jobs; skills; endings; names }`
  - `Life` per systems §5 **v1 subset**: `id, name, sex: 'm'|'f', raceId, raceLevels, age, alive, origin: { earthDeath, kingdom, familyTier }, stats: Record<StatKey, number>, health, happiness, gold, cheatSkill, jobs: { jobId: string; level: number }[], focusJob?: string, xp: number, skills: { skillId: string; tier }[], flags: Record<string, boolean|number>, cooldowns: Record<string, number>, seenEvents: string[], log: { age: number; text: string }[], deathCause?: string`
  - `Meta { endingsUnlocked: string[]; recentEvents: string[][] /* last 3 lives */; totalLives: number }`
  - `GameState { version: 1; seed: number; rngState: number; life: Life; meta: Meta; pending: string[]; chains: { id: string; atAge: number }[]; endingId?: string }`
  - `FamilyTier = 'peasant'|'merchant'|'noble'|'royal'`

- [ ] **Step 1: Tests:** a valid sample event parses; a choice with both `check` and `outcomes` fails; an event with `choices: []` fails; a minimal valid `GameState` round-trips `GameStateSchema.parse(JSON.parse(JSON.stringify(s)))`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement schemas. **Step 4:** Run → PASS.
- [ ] **Step 5: Commit** `feat(schemas): content and state schemas`.

### Task 4: Stat checks

**Files:** Create `src/engine/checks.ts`; Test `tests/engine/checks.test.ts`

**Interfaces:**
- Consumes: `Rng`, `Life`, `Check`.
- Produces: `rollCheck(life: Life, check: Check, rng: Rng): { success: boolean; roll: number; natural: number }`.

- [ ] **Step 1: Tests** (use a stub `Rng` whose `d100()` returns a fixed value):
  - stat 50, luk 0, dc 50, natural 50 → roll 100, success.
  - stat 50, luk 0, dc 50, natural 49 → roll 99, fail.
  - luk 35 adds 3: stat 50, dc 50, natural 47 → roll 100, success.
  - natural 3 with stat 100, dc 0 → fail. natural 98 with stat 0, dc 100 → success.
  - `bonus: 10` is added.
- [ ] **Step 2:** FAIL. **Step 3:** Implement per Global Constraints. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): stat checks`.

### Task 5: Conditions and effects

**Files:** Create `src/engine/conditions.ts`, `src/engine/effects.ts`; Tests `tests/engine/conditions.test.ts`, `tests/engine/effects.test.ts`

**Interfaces:**
- Consumes: `Life`, `Requires`, `Effects`, `Content`.
- Produces:
  - `meetsRequires(life: Life, req: Requires | undefined, content: Content): boolean` — `undefined` → true; every present key must hold (AND). `raceFamily` looks up the race in `content.races`.
  - `applyEffects(life: Life, effects: Effects, content: Content): { life: Life; logs: string[]; chain?: { id: string; inYears: number }; death?: string; unlockEnding?: string }` — returns a new `Life` (no mutation).
  - `gainXp(life: Life, amount: number, content: Content): { life: Life; logs: string[] }` — adds to `focusJob`; while `xp >= 100 * level` and level < job `maxLevel` and character level < 100: level up, subtract, log `"<Job> reached level N."`. Excess xp at a capped job is kept but does nothing.
  - `characterLevel(life: Life): number`.

- [ ] **Step 1: Tests:**
  - conditions: `minStat {mag: 40}` true at 40, false at 39; `notFlag ['has_pet']` false when flag true; `raceFamily ['monstrous']` true for slime; `noJob` true before awakening; combined keys AND.
  - effects: `{kar: -150}` from 0 → −100; `{health: 500}` → 100; `{gold: -999}` from 10 → 0; `flag` merges; `addSkill` adds once (no duplicates); `chainEvent` returned, not applied; input `life` object unchanged (deep-equal to a pre-call clone).
  - xp: base job level 1 + 250 xp → level 2 with 150 left; job at level 15 does not exceed 15; character level 100 blocks further levels.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): conditions, effects, xp`.

### Task 6: Event picker

**Files:** Create `src/engine/events.ts`; Test `tests/engine/events.test.ts`

**Interfaces:**
- Consumes: `meetsRequires`, `Rng`, `GameState`, `Content`.
- Produces: `eligibleEvents(state: GameState, content: Content): GameEvent[]` and `pickEvents(state: GameState, content: Content, rng: Rng, count: number): string[]`.

Rules: eligible iff `age ∈ ageRange`, not `chainOnly`, not (`once` and in `seenEvents`), `cooldowns[id]` undefined or `<= age`, `meetsRequires`. Weight = `weight × (2 if any tag equals the life's focusJob) × (0.3 if id appears in any of meta.recentEvents)`. Draw `count` without replacement via `rng.pickWeighted`.

- [ ] **Step 1: Tests:** out-of-age event never picked; `once` event already seen never picked; cooldown 3 set at age 10 → ineligible at 12, eligible at 13; `chainOnly` never picked; no duplicates within one pick; **no eligible events → `[]`**; with two events weight 1 vs weight 1 where one is in `recentEvents`, over 2 000 picks of 1 the recent one is chosen < 35% of the time.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): weighted event picker`.

### Task 7: Resolve a choice

**Files:** Create `src/engine/resolve.ts`; Test `tests/engine/resolve.test.ts`

**Interfaces:**
- Consumes: `rollCheck`, `applyEffects`, `gainXp`.
- Produces: `resolveChoice(state: GameState, content: Content, choiceIndex: number): { state: GameState; logs: string[] }` — resolves `state.pending[0]`, removes it from `pending`, uses and advances `state.rngState`.

Behavior: `check` → `success`/`failure` branch; `outcomes` → pick by `chance` weights. Apply effects; `xp` goes through `gainXp`. Push event id to `seenEvents`; if `cooldown`, set `cooldowns[id] = age + cooldown`. A returned `chain` becomes `chains.push({ id, atAge: age + inYears })`. `death` sets `life.alive = false` and `life.deathCause`. Every log string is appended to `life.log` with the current age. Throws `Error('no pending event')` if `pending` is empty, `Error('bad choice')` on out-of-range index.

- [ ] **Step 1: Tests:** check success applies `success.effects`, fail applies `failure.effects` (stub RNG); outcome chances `[1, 0]` always pick the first; event added to `seenEvents` and removed from `pending`; chain is queued with correct `atAge`; `death` effect marks dead; same state + same choice → identical result twice (determinism); empty pending throws.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): resolve choices`.

### Task 8: New life and the year loop

**Files:** Create `src/engine/life.ts`, `src/engine/year.ts`; Tests `tests/engine/life.test.ts`, `tests/engine/year.test.ts`

**Interfaces:**
- Consumes: `createRng`, `rngFromState`, `pickEvents`, `meetsRequires`, `Content`.
- Produces:
  - `newGame(seed: number, content: Content, meta?: Meta): GameState` — rolls earth death (`names.earthDeaths`, sets its flag), cheat skill (weighted by rarity: common 50, rare 30, epic 15, legendary 5; only `cheat: true` skills), race (by `Race.weight`), sex, given name, kingdom, family tier (peasant 55 / merchant 25 / noble 15 / royal 5), stats `int(5, 30)` each plus `race.statMods` (kar starts 0), health 100, happiness 70, gold by tier (0/50/300/2000), `raceLevels = race.raceLevels`, age 0, log `"You were reborn as a <race> in <kingdom>."`.
  - `yearsPerTap(life: Life, content: Content): number` — `10` if (race lifespan > 150 **or ageless**, i.e. lifespan 0) and age ≥ 20, else `1`.
  - Ageless races (lifespan 0) skip the aging health loss below and instead lose 5 health per tap once age ≥ 200 — so a slime's life still ends (~60 taps) unless later systems heal it.
  - `advanceYear(state: GameState, content: Content): GameState` — throws if `pending.length > 0` or life dead. Steps (systems §6): add `yearsPerTap` to age; health −`max(0, age − 50) / 10` (rounded) per tap for races with lifespan ≤ 150, scaled by `75 / lifespan` otherwise; run milestones; move due `chains` (atAge ≤ age) whose event passes `meetsRequires` to the front of `pending` (drop ineligible ones); then `pickEvents` for `rng.int(1, 3)` more minus chained count (min 0); if `pending` ends empty, log `"A quiet year passes."`; save `rngState`.
  - `runMilestones(life: Life, content: Content, rng: Rng): { life: Life; logs: string[] }` — at the first tap where age ≥ 12 and `jobs` is empty: **Awakening** — weighted pick among `jobs` with `tier === 'base' && awakenable && meetsRequires`, weight `1 + stats[primary] / 10`; add `{ jobId, level: 1 }`, set `focusJob`, log `"At the Awakening Ceremony, your Calling is revealed: <Job>."`.

- [ ] **Step 1: Tests:** `newGame(42, content)` twice → deep-equal; all stats within bounds; races without `monstrous` family never have monstrous-only flags; `advanceYear` with a pending event throws; a human goes 0 → 1; an elf at 20 goes to 30; a slime at 200 with health 100 has health 95 after one tap (age 210); age 12 grants exactly one job and logs the Calling; a due chain whose event `requires` fails is dropped and not in `pending`; **with a content set whose only event is age 90+, a newborn's `advanceYear` leaves `pending` empty and logs "A quiet year passes."**
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): new life and year loop with awakening`.

### Task 9: Death and endings

**Files:** Create `src/engine/death.ts`; Modify `src/engine/year.ts` (call `checkDeath` at the end of `advanceYear`), `src/engine/resolve.ts` (health 0 → death); Test `tests/engine/death.test.ts`

**Interfaces:**
- Produces:
  - `oldAgeChance(age: number, lifespan: number): number` — `0` if `age < 0.8L`, else `min(1, ((age − 0.8L) / (0.3L))²)`.
  - `checkDeath(life: Life, content: Content, rng: Rng): string | null` — `'health'` if health ≤ 0; `'old_age'` if `rng.chance(oldAgeChance)`; else null. Slime races (lifespan 0 = ageless) skip old age.
  - `pickEnding(life: Life, content: Content): Ending` — highest `priority` whose `requires` holds (incl. `minAge`, `maxAge`, `deathCause`); content must include a fallback ending with no requires and priority 0.
  - `finishLife(state: GameState, content: Content): GameState` — sets `endingId`, adds it to `meta.endingsUnlocked` (unique), pushes this life's `seenEvents` to `meta.recentEvents` (keep last 3), `totalLives + 1`, clears `pending` and `chains`.

- [ ] **Step 1: Tests:** `oldAgeChance(50, 75) === 0`; `oldAgeChance(83, 75) === 1`; health 0 → `'health'`; ageless race never `'old_age'` at age 5000; ending with priority 10 beats priority 1 when both match; fallback chosen when none match; `finishLife` keeps only 3 recent-event lists and doesn't duplicate an unlocked ending.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): death and endings`.

### Task 10: Starter content + content checker

**Files:** Create `src/content/*.json`, `src/content/events/*.json`, `src/content/index.ts`, `tools/content-check.ts`; Test `tests/content.test.ts`

**Interfaces:**
- Produces: `loadContent(): Content` (parses every file with its schema; throws with file + path on error) and `checkContent(content: Content): string[]` (exported from `tools/content-check.ts`; empty array = OK).

**Content (all original names, power §1–§2, §5):**
- Races (7): Human (kin, 75), Elf (kin, 600), Dwarf (kin, 220), Wolfkin (beastblood, 90, raceLevels 10), Catkin (beastblood, 85, raceLevels 10), Slime (monstrous, lifespan 0 = ageless, raceLevels 15), Goblin (monstrous, 45, raceLevels 15). Weights 30/12/12/12/12/6/6.
- Jobs (12 base, `awakenable: true`): Swordsman, Lancer, Archer, Brawler, Mage, Cleric, Scout, Tamer (combat); Merchant, Smith, Farmer, Bard (life).
- Cheat skills (8, `tier: 'unique'`, `cheat: true`): Appraisal Eye, Second Wind, Monster Whisperer, Infinite Pantry, Silent Casting, Golden Touch, Iron Body, Fate's Favor — mixed rarities.
- Endings (≥ 10): fallback "An Ordinary Life", "Died Peacefully of Old Age", "Lost to Recklessness" (deathCause health, maxAge 30), "Elder of the Village" (minAge 70), "Slime Who Outlived Kingdoms" (race slime, minAge 300), etc.
- Names: 30 m + 30 f given names, 6 kingdoms, 8 earth deaths.
- Events (≥ 30 across childhood 0–11, teen 12–17, adult 18–59, elder 60+): include the slime pet event from systems §7, at least 3 events with stat checks, 1 chain (rival at 13 → duel at 16, `chainOnly`), 1 with a `death` outcome, events tagged with job ids.

**Checker rules:** every `chainEvent.id` exists; every `addSkill` exists; every `job`/`race`/`hasSkill`/`cheatSkill` in any `requires` exists; every `chainOnly` event is referenced by some `chainEvent`; every non-chain event's `ageRange` is reachable by at least one race; a fallback ending exists; event ids are unique.

- [ ] **Step 1: Tests:** `loadContent()` succeeds; `checkContent(loadContent())` is `[]`; a fixture with a dangling `chainEvent` returns a message naming the event id.
- [ ] **Step 2:** FAIL. **Step 3:** Write content, loader, checker (CLI prints problems, exits 1 if any). **Step 4:** PASS; `npm run content:check` exits 0.
- [ ] **Step 5: Commit** `feat(content): starter content and checker`.

### Task 11: Saves

**Files:** Create `src/platform/save.ts`; Test `tests/platform/save.test.ts`

**Interfaces:**
- Produces:
  ```ts
  interface SaveStore { load(): Promise<string | null>; save(raw: string): Promise<void>; clear(): Promise<void> }
  const localSaveStore: SaveStore            // key 'isekai-life/save'
  function memorySaveStore(): SaveStore      // for tests
  function serialize(state: GameState): string
  function deserialize(raw: string | null): GameState | null  // JSON parse → migrate → GameStateSchema.safeParse; null on any failure
  const migrations: Record<number, (s: unknown) => unknown>  // empty for v1
  ```

- [ ] **Step 1: Tests:** round-trip equals original; **`deserialize('{not json')` → null; `deserialize('{"version":1}')` → null**; **a state with a pending event, serialized then deserialized, has the same `pending[0]`, and `resolveChoice(…, 0)` gives deep-equal results on original vs reloaded**; a `version: 0` save passes through a test-registered migration.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(platform): versioned saves`.

### Task 12: Headless life simulator

**Files:** Create `tools/sim.ts`; Test `tests/sim.test.ts`

**Interfaces:**
- Consumes: `newGame`, `advanceYear`, `resolveChoice`, `finishLife`, `loadContent`.
- Produces: `simulateLives(n: number, seed: number, content: Content): SimReport` where `SimReport { lives: number; medianAge: number; taps: { median: number; max: number }; byRace: Record<string, number>; byJob: Record<string, number>; endings: Record<string, number>; deathCauses: Record<string, number>; neverSeen: string[] }`. Bot picks a random choice index. Hard stop at 2 000 taps per life (counts as `'stuck'` death cause). CLI: `npm run sim -- --lives 10000 --seed 1` prints the report as a table.

- [ ] **Step 1: Tests:** `simulateLives(200, 1, loadContent())`: no throws; `deathCauses.stuck` is undefined; `taps.max ≤ 120` (lives fit a mobile session); `byJob` has ≥ 8 distinct jobs; same seed → identical report.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Run `npm run sim -- --lives 10000` and note any `neverSeen` events in the commit message.
- [ ] **Step 5: Commit** `feat(tools): headless life simulator`.

> If any race breaks `taps.max`, tune the aging numbers in Task 8 (not the test) and note the change in the commit message.

### Task 13: Game store

**Files:** Create `src/store/game.ts`; Test `tests/store/game.test.ts`

**Interfaces:**
- Consumes: engine functions, `SaveStore`, `deserialize`/`serialize`, `loadContent`.
- Produces: `createGameStore(save: SaveStore, content: Content)` returning a Zustand store with state `{ status: 'loading'|'playing'|'dead'; game: GameState | null }` and actions `init(): Promise<void>` (load save or `newGame(seed)`; seed from an injected `seedSource` defaulting to `crypto.getRandomValues`), `ageUp()`, `choose(i: number)`, `newLife()` (keeps `meta`). Every action autosaves; when `life.alive` turns false, calls `finishLife` and sets `status: 'dead'`.

- [ ] **Step 1: Tests** (memory save store, fixed seed): `init` with empty store starts a life at age 0; `ageUp` then reload via a fresh store with the same `SaveStore` resumes the same age and pending; `choose` with no pending is a no-op (no throw); a death sets `status 'dead'` and `game.endingId`; `newLife` keeps `meta.totalLives`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(store): game store with autosave`.

### Task 14: Minimal playable UI

**Files:** Create `src/ui/App.tsx`, `src/ui/screens/LifeScreen.tsx`, `src/ui/screens/DeathScreen.tsx`, `src/ui/components/EventCard.tsx`, `src/ui/components/StatBars.tsx`, `src/ui/base.css`; Modify `src/main.tsx`; Test `tests/ui/app.test.tsx`

**Interfaces:**
- Consumes: `createGameStore(localSaveStore, loadContent())`.

Screens (systems §18, items 3, 4, 6 only; plain styling — the visual design system is Plan 7):
- **LifeScreen:** header (name, age, race, job + level), `StatBars` (5 stats + health + happiness), scrolling log (newest at bottom, auto-scrolls), big **Age +1** button (disabled while an event is pending). Mobile-first: max-width 480 px, button ≥ 56 px tall, fixed to the bottom.
- **EventCard:** modal over the life screen with title, text, one button per choice; cannot be dismissed without choosing.
- **DeathScreen:** ending title + text, age at death, job, "New Life" button.

- [ ] **Step 1: Tests** (RTL, memory store, fixed seed): renders "Age +1"; clicking it increments the shown age; when an event is pending its title shows and Age +1 is disabled; clicking a choice closes the card; forcing a dead state shows the ending title and "New Life".
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Run `npm run dev`, open the LAN URL on a phone, play one life to the end. Check: no layout overflow at 375 px wide, the card is readable, reload mid-event keeps the card.
- [ ] **Step 6: Commit** `feat(ui): minimal playable life loop`.

---

## Later plans (not in this plan)

2. **Activities & training** — action points (3/year), Train menu, mana growth by age (×3 / ×2 / ×1), magic schools + circles, martial schools, mastery ladder.
3. **Guilds & dungeons** — guild registration at 15, ranks F→S+, quest board, floor-by-floor dives with checkpoints, threat ranks.
4. **Relationships & bloodline** — family, party, romance, children, heirs, inheritance, soul-forged heirlooms.
5. **Deep power systems** — skill tiers + evolution, advanced/apex jobs, Monstrous Ascension, Arcane Paths (elixirs, Embodiment, Sanity, Essence), gear grades, Bound Relics.
6. **Opening sequence + content pass** — Earth death / goddess / rebirth screens, content to v1 targets, sim-driven balancing.
7. **Visual design system** — anime UI theme, tokens, portraits, card animation.
8. **Mobile release** — Capacitor Android/iOS, monetization hooks.

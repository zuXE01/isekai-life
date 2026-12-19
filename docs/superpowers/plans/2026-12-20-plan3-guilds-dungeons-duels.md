# Isekai Life — Plan 3: Guilds, Dungeons & Duels

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** From age 15 the player can register with a guild, take quests from a 3-quest board, climb ranks F → S+ through reputation and promotion trials, duel named rivals with the martial-school matchup, and dive dungeons floor by floor (push your luck: go deeper or retreat with the loot, checkpoints every 5 floors, boss floors, threat ranks), with deaths, endings and events that know about all of it.

**Architecture:** Plan 2's pure engine gains `combat.ts` (power, threat ranks, floor and duel resolution) and `guild.ts` (ranks, reputation, quest board). The action set in `actions.ts` grows (`join_guild`, `quest`, `rank_trial`, `duel`, `dive`, `dive_deeper`, `dive_retreat`); a dive is stored on the life so it survives a reload and blocks everything else until it ends. Content gains `guilds.json`, `dungeons.json`, `quests.json`, `duelists.json` and `events/guild.json`. Saves go to version 3 with a v2→v3 migration. The UI gets an Adventure sheet and a Dive panel; visual polish stays in Plan 7.

**Tech Stack:** unchanged — TypeScript (strict), React 19, Zustand, Zod 4, Vitest, tsx.

**Specs:** `docs/specs/2026-12-19-systems-design.md` §6 (activity menus, action points), §11 (guilds and ranks), §12 (dungeons), §13 (death causes, endings), §14 (gold); `docs/specs/2026-12-19-power-systems.md` §4 (martial matchup), §8 (adventurer and threat ranks), §10 (combat power). Plan 2 (`docs/superpowers/plans/2026-12-20-plan2-activities-training.md`) describes the code you are extending.

## Global Constraints

- All Plan 1 and Plan 2 constraints still hold: engine purity (no React/Zustand/`window`/`localStorage`/`Math.random`/`Date.now` under `src/engine/**`); every random draw through `Rng` with `rngState` written back; stat clamps; level budget ≤ 100; `ACTION_POINTS_PER_YEAR = 3`; every name and line of text original (nothing from BitLife or the reference series).
- **Ranks:** `RANKS = ['F','E','D','C','B','A','S','S+']`; `rankIndex('F') = 0 … rankIndex('S+') = 7`. Rank titles are letters; S+ is shown as `"S+ Legend"`.
- **Minimum age** for every guild, quest, duel and dungeon action: **15**.
- **Combat power** (power §10, gear and party not built yet so they are 0):
  `power = characterLevel + primaryStat + 5 × bestMartialRank + 5 × bestSpellCircle`
  where `primaryStat` = the focus job's primary stat, or `max(str, mag)` with no job; `bestMartialRank` = highest rank over martial schools; `bestSpellCircle` = highest `maxCircle` over magic schools (Plan 2 `maxCircle`).
- **Threat rank of a danger value:** `threatRank(d)` = `F` < 20 ≤ `E` < 40 ≤ `D` < 60 ≤ `C` < 80 ≤ `B` < 100 ≤ `A` < 130 ≤ `S` < 170 ≤ `Calamity` < 220 ≤ `Cataclysm`.
- **Dungeon floor** (systems §12): `danger = floor × dungeon.dangerPerFloor`, × 1.5 (rounded) on a boss floor. `score = d100 + power − danger`:
  - `≥ 80` clear: loot `goldPerFloor × floor`, xp `15 × floor`
  - `40–79` clear: loot `goldPerFloor × floor`, health −`rng.int(5,15)`
  - `10–39` forced retreat: health −`rng.int(20,40)`, the dive ends with the loot banked
  - `< 10` death check: holder of `second_wind` with flag `second_wind_used` unset survives at health 10, sets the flag, dive ends banked; otherwise the life dies with cause `dungeon`.
  After any health loss, health 0 also kills (cause `dungeon`).
- **Dive flow:** `dive` costs 1 action point and starts at floor `checkpoint + 1`, where `checkpoint = 5 × floor(deepest / 5)`; that first floor resolves immediately. `dive_deeper` and `dive_retreat` cost 0 action points and exist only during a dive. Retreat banks loot into gold and xp. Clearing the dungeon's last floor ends the dive banked and sets flags `conquered_<dungeonId>` and `conquered_any`. While `life.dive` is set: every other action is disabled with `"Finish the dive first"` and `advanceYear` throws.
- **First-time depth reward:** clearing a floor deeper than `deepestFloor[dungeon]` gives reputation `+5 × floor` (guild members only) and updates the record; a first boss-floor clear logs the boss name from content and sets flag `boss_<dungeonId>_<floor>`.
- **Reputation to request promotion** from rank index r: `REP_TO_PROMOTE = [100, 250, 500, 900, 1500, 2500, 4000]` (F→E … S→S+). Promotion trial: check `{ stat: guild.stat, dc: 15 + 10 × r }` (Plan 1 check formula); success → rank + 1, failure → reputation −10% (floored). Reputation is an int ≥ 0.
- **Quest board:** 3 quests — two at the player's rank, one at rank + 1 (capped at S+) — rolled when joining and at the start of every `advanceYear` while in a guild; quest templates are picked from content filtered by the guild id. A quest of rank index q: `dc = 10 + 10 × q`, `+10` if above the player's rank; reward gold `20 × (q + 1)²`; reward reputation `10 × (q + 1)`; xp `20 + 10 × q`; failure costs health `10 + 5 × q`. A taken quest leaves the board. Health 0 from a quest kills (cause `quest`).
- **Duels:** your score `d100 + power + style`, theirs `d100 + duelist.power`; ties go to the duelist. `style` = +10 if your best martial school beats theirs, −10 if theirs beats yours, else 0; matchup **Tempest > Serpent > Still Water > Tempest** (power §4); a duelist or player with no martial school gives 0. Win: gold `duelist.purse`, and on the first win only, reputation `+duelist.rep` (members) and flag `beat_<duelistId>`. Loss: health −`rng.int(10, 25)`; health 0 kills (cause `duel`). Listed duelists: rank index ≤ the player's rank index + 1 (no guild counts as F).
- **One guild at a time.** Joining needs age 15, no guild, and the guild's `requires`.
- `GameState.version` becomes `3`; `CURRENT_VERSION = 3`.

## Review Focus

1. **Reloading mid-dive** (app killed between floors) — the dive panel comes back on the same floor with the same loot; Age +1 and every other action stay blocked until the player retreats or the dive ends. *(Task 6 + Task 8 tests)*
2. **A version 2 save from Plan 2** — loads as version 3 with no guild, an empty board, no records and no dive, and plays on. *(Task 1 test)*
3. **Dying inside an action** (quest failure, duel loss or a floor at health 10) — the life ends with the right cause, the ending screen shows, pending events and the dive are cleared, and the store never crashes. *(Task 5 + Task 6 + Task 7 tests)*
4. **Second Wind** — saves exactly one death per life, inside a dive; a second deadly floor kills. *(Task 3 test)*
5. **Rank edges** — a member at S+ has no promotion trial; the board never offers a rank above S+; a guild member at rank D cannot enter a minRank-B dungeon and is told why. *(Task 2 + Task 5 + Task 6 tests)*

---

## File Structure

```
src/
  schemas/content.ts    + Rank, Guild, Dungeon, QuestTemplate, Duelist schemas; Requires.inGuild/minGuildRank/minFloor; Effects.reputation
  schemas/state.ts      Life v3: guild?, questBoard, deepestFloor, dive?; version 3
  engine/combat.ts      NEW: combatPower, threatRank, resolveFloor, resolveDuel, styleEdge
  engine/guild.ts       NEW: RANKS, rankIndex, REP_TO_PROMOTE, rollQuestBoard, questNumbers
  engine/actions.ts     + guild/quest/rank_trial/duel/dive/dive_deeper/dive_retreat; death inside actions
  engine/conditions.ts  + inGuild, minGuildRank, minFloor (+ block reasons)
  engine/effects.ts     + reputation effect
  engine/year.ts        throws during a dive; rerolls the board
  engine/life.ts        v3 defaults
  content/guilds.json dungeons.json quests.json duelists.json events/guild.json   NEW
  content/endings.json  + dungeon / rank endings; 'dungeon' added to the dungeon death ending
  content/index.ts      loads the new files
  platform/save.ts      CURRENT_VERSION 3, migration v2→v3
  store/game.ts         ageUp no-op during a dive
  ui/components/AdventureSheet.tsx DivePanel.tsx GuildBadge.tsx   NEW
  ui/screens/LifeScreen.tsx       Adventure button; dive panel; guild line
tools/content-check.ts  guild/dungeon/quest/duelist refs
tools/sim.ts            bot dives (retreats below 50 health), quests, duels; guild + depth report
```

---

### Task 1: Version 3 schemas, migration and fixtures

**Files:** Modify `src/schemas/content.ts`, `src/schemas/state.ts`, `src/engine/types.ts`, `src/platform/save.ts`, `src/engine/life.ts`, `tests/helpers/fixtures.ts`; Tests `tests/schemas.test.ts`, `tests/platform/save.test.ts`, `tests/engine/life.test.ts`

**Interfaces:**
- Produces (content):
  - `RankSchema = z.enum(['F','E','D','C','B','A','S','S+'])`, `type Rank`
  - `Guild { id; name; text; stat: StatKey; requires?: Requires }`
  - `Dungeon { id; name; text; minRank: Rank; floors: int ≥ 1; dangerPerFloor: number > 0; goldPerFloor: number ≥ 0; bosses: Record<string /* floor */, string /* boss name */> }` — every boss key is an int string in `1..floors`.
  - `QuestTemplate { id; title; text; stat: StatKey; guilds: string[] }`
  - `Duelist { id; name; title; rank: Rank; school?: string; power: number; purse: number ≥ 0; rep: int ≥ 0; text }`
  - `Requires` gains `inGuild?: string[]`, `minGuildRank?: Rank`, `minFloor?: Record<string, int>`.
  - `Effects` gains `reputation?: number`.
  - `Content` gains `guilds`, `dungeons`, `quests`, `duelists`.
- Produces (state): `Life` gains
  - `guild?: { guildId: string; rank: Rank; reputation: int ≥ 0 }`
  - `questBoard: { templateId: string; rank: Rank }[]` (max 3)
  - `deepestFloor: Record<string, int ≥ 0>`
  - `dive?: { dungeonId: string; floor: int ≥ 0 /* last cleared */; loot: number ≥ 0; xp: number ≥ 0 }`
  - `GameState.version: 3`. `newGame` sets `questBoard: []`, `deepestFloor: {}`, no guild, no dive.
- `save.ts`: `CURRENT_VERSION = 3`; `migrations[2]` adds the defaults above. A v1 save migrates through both steps.
- Fixtures: guild `adventurers` (stat str); dungeon `test_cave` (minRank F, floors 10, dangerPerFloor 10, goldPerFloor 5, bosses `{ "5": "Cave Warden", "10": "Old Root" }`); dungeon `deep_vault` (minRank B); quest templates `rats` (str, `["adventurers"]`) and `escort` (cha); duelists `tempest_ace` (school tempest_school, rank D, power 40) and `still_kid` (school still_water_school, rank F, power 10).

- [ ] **Step 1: Tests:** schemas accept the fixtures and reject a dungeon boss key `"11"` on a 10-floor dungeon and a guild rank `"Z"`; a v2 save (Plan 2 fixture) deserializes to version 3 with `questBoard []`, `deepestFloor {}`, no guild/dive, keeping its pending event; a v1 save reaches version 3; `newGame` has the v3 defaults.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite; fix fixtures that build `GameState` by hand).
- [ ] **Step 5: Commit** `feat(schemas): save v3 for guilds, dungeons and duels`.

### Task 2: Guild formulas

**Files:** Create `src/engine/guild.ts`; Test `tests/engine/guild.test.ts`

**Interfaces:**
- Produces:
  ```ts
  const RANKS: readonly Rank[]
  const REP_TO_PROMOTE: readonly number[]          // length 7
  function rankIndex(rank: Rank): number
  function rankLabel(rank: Rank): string           // 'S+' → 'S+ Legend', others unchanged
  function promotionDc(rank: Rank): number         // 15 + 10 × index
  function canRequestPromotion(guild: NonNullable<Life['guild']>): boolean   // below S+ and rep ≥ threshold
  function questNumbers(questRank: Rank, playerRank: Rank): { dc: number; gold: number; rep: number; xp: number; risk: number }
  function rollQuestBoard(life: Life, content: Content, rng: Rng): Life['questBoard']
  ```
  `rollQuestBoard` returns `[]` with no guild; otherwise 3 entries (two at rank, one at rank + 1 capped at S+), templates drawn uniformly from those whose `guilds` include the life's guild, without repeats while the pool allows.

- [ ] **Step 1: Tests:** `rankIndex('F')=0`, `('S+')=7`; `rankLabel('S+')='S+ Legend'`; `promotionDc('C')=45`; `canRequestPromotion` false at rep 99 rank F, true at 100, false at S+ with any rep; `questNumbers('D','D')` = `{ dc: 30, gold: 180, rep: 30, xp: 40, risk: 20 }`, `questNumbers('C','D')` dc 50; board at rank S+ never contains a rank above S+; board for a non-member is `[]`; same rng state → same board.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): guild ranks and quest board`.

### Task 3: Combat — power, threat, floors, duels

**Files:** Create `src/engine/combat.ts`; Test `tests/engine/combat.test.ts`

**Interfaces:**
- Consumes: `characterLevel`, `maxCircle`, `rankIn`, `Rng`.
- Produces:
  ```ts
  function combatPower(life: Life, content: Content): number
  function threatRank(danger: number): Rank | 'Calamity' | 'Cataclysm'
  function floorDanger(dungeon: Dungeon, floor: number): number
  function styleEdge(mine: string | undefined, theirs: string | undefined): -10 | 0 | 10
  type FloorResult =
    | { kind: 'clear'; gold: number; xp: number; healthLoss: number }
    | { kind: 'retreat'; healthLoss: number }
    | { kind: 'deadly' }
  function resolveFloor(life: Life, content: Content, dungeon: Dungeon, floor: number, rng: Rng): FloorResult
  function resolveDuel(life: Life, content: Content, duelist: Duelist, rng: Rng): { won: boolean; healthLoss: number }
  ```
  `styleEdge` takes martial school ids; `bestMartialSchool(life, content)` (exported) returns the id of the highest-rank martial school (content order breaks ties) or undefined at rank 0. Second Wind is applied by the caller (Task 5), not here.

- [ ] **Step 1: Tests:** power of a level-1 swordsman (raceLevels from fixture) with str 30, Tempest rank 2 and no magic = `characterLevel + 30 + 10`; a mage with flame rank 4 and mage level 10 adds `5 × 3`; no job uses `max(str, mag)`; `threatRank` at 0, 19, 20, 129, 130, 219, 220 → F, F, E, A, S, Calamity, Cataclysm; `floorDanger(test_cave, 5)` = 75 (boss ×1.5), floor 4 = 40; `styleEdge('tempest_school','serpent_school')=10`, `('serpent_school','tempest_school')=-10`, `('still_water_school','tempest_school')=10`, undefined → 0; `resolveFloor` returns each of the four bands for seeded rolls (choose power/danger so a known `d100` lands in each band and name the seed); `resolveDuel` tie goes to the duelist (stub rng with equal rolls); determinism.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): combat power, threat ranks, floors and duels`.

### Task 4: Conditions and effects for guilds and depth

**Files:** Modify `src/engine/conditions.ts`, `src/engine/effects.ts`; Tests `tests/engine/conditions.test.ts`, `tests/engine/effects.test.ts`

**Interfaces:**
- Produces:
  - `meetsRequires`: `inGuild` (member of one of the listed guilds), `minGuildRank` (member with rank index ≥), `minFloor` (every listed dungeon's `deepestFloor` ≥ value; missing = 0).
  - `choiceBlockReason` reasons: unmet `inGuild` → `"Needs <Guild name> membership"`; unmet `minGuildRank` → `"Needs rank <R>"`; unmet `minFloor` → `"Needs floor <n> of <Dungeon>"`. Plan 2 reasons keep priority (mana first).
  - `applyEffects` `reputation`: adds to `guild.reputation`, floors at 0, rounds to int; a non-member is unchanged.

- [ ] **Step 1: Tests:** each key true/false at its boundary (rank D vs `minGuildRank: 'D'` true, `'C'` false; no guild false); the three reason strings exactly; `reputation: -500` from 120 → 0; `reputation: 15` on a non-member leaves `guild` undefined.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): guild and depth conditions`.

### Task 5: Guild, quest and duel actions

**Files:** Modify `src/engine/actions.ts`, `src/engine/year.ts`; Tests `tests/engine/actions.test.ts`, `tests/engine/year.test.ts`

**Interfaces:**
- Consumes: Task 2 and 3 functions, `rollCheck`, `gainXp`, `meetsRequires`.
- Produces: `Action` gains
  ```ts
  | { type: 'join_guild'; guild: string }
  | { type: 'quest'; slot: 0 | 1 | 2 }
  | { type: 'rank_trial' }
  | { type: 'duel'; duelist: string }
  ```
  and `availableActions` lists them after Rest in this order: one Join per guild (only while not a member), one Quest per board slot, Promotion trial (only while `canRequestPromotion`), one Duel per listed duelist.
  - Labels: `"Join <Guild>"`, `"Quest (<R>): <title>"`, `"Promotion trial: rank <next>"`, `"Duel <name>, <title>"`.
  - Reasons: `"Too young"` (< 15), `"Requirements not met"` (guild `requires`), plus Plan 2's shared blocks.
  - Logs: join `"You registered with the <Guild> at rank F."`; quest success `"Quest done: <title> (+<gold> gold, +<rep> rep)."`, failure `"Quest failed: <title>."`; trial success `"Promoted to rank <R>!"`, failure `"The examiners were not convinced."`; duel win `"You beat <name> in a duel (+<gold> gold)."`, loss `"<name> beat you in a duel."`.
  - **Death inside an action:** after any action, health 0 → `alive = false`, `deathCause` (`quest` / `duel` / `dungeon`), log `"You died (<cause>)."`, pending cleared. (`dive` arrives in Task 6.)
  - `join_guild` rolls the board; `advanceYear` rerolls it every tap for members.

- [ ] **Step 1: Tests:** at age 14 join is disabled `"Too young"`; joining sets rank F, rep 0, a 3-quest board and spends 1 AP; a second Join is absent once a member; quest success pays gold/rep/xp and removes the slot (seeded), failure costs `risk` health; **a quest failure at health ≤ risk ends the life with cause `quest`** and later actions report `"Life is over"`; promotion trial absent at rep 99 and present at 100; success → E, failure → rep −10%; S+ shows no trial; duel listing respects rank index + 1; a first duel win sets `beat_<id>` and adds rep, a second win adds gold only; style edge changes the outcome for a fixed roll; `advanceYear` gives members a fresh board.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(engine): guild, quest and duel actions`.

### Task 6: Dungeon dives

**Files:** Modify `src/engine/actions.ts`, `src/engine/year.ts`; Tests `tests/engine/dive.test.ts`, `tests/engine/year.test.ts`

**Interfaces:**
- Produces: `Action` gains `| { type: 'dive'; dungeon: string } | { type: 'dive_deeper' } | { type: 'dive_retreat' }`.
  - `availableActions` during a dive returns **only** Go deeper and Retreat (labels `"Go deeper (floor <n>, threat <T>)"`, `"Retreat with <gold> gold"`); otherwise one Enter per dungeon after the duels: label `"Enter <Dungeon> (floor <start>)"`, reasons `"Too young"`, `"Join a guild first"`, `"Needs rank <minRank>"`, `"Already conquered"` (all floors cleared — dungeons can be re-entered only below that; v1 keeps it closed).
  - Each floor: Global Constraints rules; logs `"Floor <n> cleared (+<gold> gold)."`, `"Floor <n>: you were driven back."`, boss first clear `"You defeated <Boss> on floor <n>!"`, conquest `"You conquered <Dungeon>!"`, retreat `"You left <Dungeon> with <gold> gold."`, Second Wind `"Second Wind pulled you back from death."`.
  - `advanceYear` throws `'advanceYear: finish the dive first'` while `life.dive` is set.

- [ ] **Step 1: Tests:** entering spends 1 AP and resolves floor 1; deeper and retreat spend 0 AP; during a dive every other action is absent and `advanceYear` throws; retreat banks gold and xp and clears the dive; forced retreat banks too; a checkpoint of deepest 7 starts at floor 6; a new depth record adds `5 × floor` rep for a member; a boss floor's first clear logs the boss and sets its flag; clearing floor 10 of `test_cave` conquers it (flags set, dive ended, Enter shows `"Already conquered"`); **Second Wind holder survives one deadly floor at health 10 and dies on the next**; a non-holder dies with cause `dungeon` and the dive is cleared; rank D cannot enter `deep_vault` (`"Needs rank B"`); same state + same actions → identical result.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): floor-by-floor dungeon dives`.

### Task 7: Content, endings and checker

**Files:** Create `src/content/guilds.json`, `dungeons.json`, `quests.json`, `duelists.json`, `events/guild.json`; Modify `src/content/endings.json`, `src/content/index.ts`, `tools/content-check.ts`; Test `tests/content.test.ts`

**Content (all names ours):**
- **Guilds (4):** an adventurers' guild (str), a mages' tower (mag, requires mag ≥ 30), a thieves' den (luk, requires kar ≤ 0), a merchants' league (cha). One-line `text` each.
- **Dungeons (3):** a starter dungeon (minRank F, 15 floors, dangerPerFloor 8), a mid dungeon (minRank C, 30 floors, dangerPerFloor 9), a deep dungeon (minRank A, 50 floors, dangerPerFloor 10); a boss every 5th floor with a name; goldPerFloor 5 / 15 / 40. Tune only so the sim stays green (Task 8).
- **Quest templates:** ≥ 18, every guild has ≥ 4.
- **Duelists:** ≥ 8 across ranks F–S, at least two per martial school, one with no school.
- **Events (`events/guild.json`):** ≥ 10, using `inGuild` / `minGuildRank` / `minFloor` / `reputation`: a registration-day event at 15, a promotion ceremony, a party offer, a dungeon rumour that needs `minFloor`, a rival guild clash, a S-rank summons. Every event keeps ≥ 1 choice with no `requires` and no `manaCost`.
- **Endings:** `conqueror_of_the_depths` (flag `conquered_any`), `legend_of_the_guild` (`minGuildRank: 'S'`), `slain_in_a_duel` (deathCause `duel`); add `dungeon` and `quest` to the existing dungeon death ending's causes.

**Checker rules (new):** every `inGuild` / quest `guilds` / duelist `school` / `minFloor` dungeon id exists; boss floors within `floors`; every guild has ≥ 3 quest templates (enough for a board without repeats); events using `inGuild` are reachable (age range includes ≥ 15).

- [ ] **Step 1: Tests:** `checkContent(loadContent())` is `[]`; counts (4 guilds, 3 dungeons, ≥ 18 quests, ≥ 8 duelists, ≥ 74 events, ≥ 15 endings); a fixture quest naming a missing guild → error; a guild event with `ageRange [5, 12]` → unreachable error; a duelist with an unknown school → error.
- [ ] **Step 2:** FAIL. **Step 3:** Write content, loader, checker. **Step 4:** PASS; `npm run content:check` exits 0.
- [ ] **Step 5: Commit** `feat(content): guilds, dungeons, quests, duelists and guild events`.

### Task 8: Simulator adventures

**Files:** Modify `tools/sim.ts`; Test `tests/sim.test.ts`

**Interfaces:**
- Produces: `SimReport` gains `guild: { joinedPct: number; rankCounts: Record<Rank, number> }` and `dungeons: { medianDeepest: number; conqueredPct: number }`. Bot: during a dive, retreat when health < 50, else go deeper; otherwise unchanged (random enabled action, random available choice).

- [ ] **Step 1: Tests:** 200 lives: no throws, no `stuck`, `taps.max ≤ 120`, `joinedPct > 30`, at least one life reaches rank C, `medianDeepest > 0`, determinism; Plan 2 assertions kept.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Run `npm run sim -- --lives 10000 --seed 1`. Targets: `dungeon` + `quest` + `duel` deaths together 5–25% of lives; old age still the top cause. Tune content numbers (not formulas) to land there; put the table in the commit message.
- [ ] **Step 5: Commit** `feat(tools): sim takes quests, duels and dives`.

### Task 9: Store guards

**Files:** Modify `src/store/game.ts`; Test `tests/store/game.test.ts`

**Interfaces:**
- Produces: `ageUp()` is a no-op while `game.life.dive` is set; `act` works for every new action; a death inside `act` settles through `finishLife` (ending shown, status `dead`).

- [ ] **Step 1: Tests:** **reload mid-dive** (memory store) restores the same floor and loot and `ageUp` stays a no-op until `act({type:'dive_retreat'})`; a deadly quest via `act` → status `dead` with an `endingId`; a v2 raw save loads through the store and plays.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(store): dive-safe aging and action deaths`.

### Task 10: Adventure sheet and dive panel

**Files:** Create `src/ui/components/AdventureSheet.tsx`, `src/ui/components/DivePanel.tsx`, `src/ui/components/GuildBadge.tsx`; Modify `src/ui/components/TrainSheet.tsx`, `src/ui/screens/LifeScreen.tsx`, `src/ui/base.css`; Test `tests/ui/adventure.test.tsx`

**Interfaces:**
- Consumes: `availableActions`, `combatPower`, `threatRank`, `floorDanger`, `rankLabel`, store `act`.

UI (plain styling; the heraldic look is Plan 7):
- **TrainSheet** shows only Plan 2's action types (filter by type), so new actions don't leak into it.
- **LifeScreen footer:** **Adventure** button between Train and Age +1 (disabled while an event is pending or under 15, with `title="From age 15"`).
- **AdventureSheet:** groups **Guild** (join / promotion trial), **Quest board**, **Duels**, **Dungeons**; each dungeon row shows deepest floor, checkpoint and its minRank; disabled options show their reason; the sheet header shows combat power.
- **DivePanel:** while `life.dive` is set, a modal like the event card (`role="dialog"`, not closable): dungeon name, current floor, next floor's threat rank, loot so far, health, and the two buttons; Age +1 is disabled underneath.
- **GuildBadge:** under the header, `"<Guild> · rank <label> · <rep> rep"` for members.

- [ ] **Step 1: Tests** (memory store, fixed seed, fixtures): Adventure is disabled before 15; joining shows the badge and a 3-row board; a quest tap lowers AP; entering a dungeon opens the dive panel and Age +1 is disabled; Retreat closes the panel and the gold shows in the stats; reload mid-dive shows the panel again; Train sheet doesn't list guild actions.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS; `npm run build` passes.
- [ ] **Step 5:** Browser check at 375×812: reach 15, join, take quests, duel, dive to a boss floor, reload mid-dive, retreat, die in a dive once (a weak character) and see the ending. No overflow, no console errors.
- [ ] **Step 6: Commit** `feat(ui): adventure sheet and dive panel`.

---

## Not in this plan

Gear, weapons, materials and grades (`weaponPower`, Plan 5); party members and `partyBonus`, party deaths and romance (Plan 4); scripted boss events, dungeon cores and Demon Sovereign Crowning (Plan 5); founding your own guild, expulsion and leaving a guild as event chains (Plan 6 content pass); the S+ "max 3 living" world cap (needs world NPC state; S+ is reachable by anyone in v1 — revisit in Plan 6); re-entering a conquered dungeon; the reigning Mythic NPCs of the schools (Plan 5); visual design of these screens (Plan 7, the heraldic look already chosen).

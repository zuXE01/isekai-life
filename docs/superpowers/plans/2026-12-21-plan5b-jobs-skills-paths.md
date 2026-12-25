# Isekai Life — Plan 5B: Jobs, Skills, Ascensions & Arcane Paths

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The deep power systems arrive:
- You learn more jobs than your Calling and climb to advanced and apex jobs.
- Your goddess-given cheat skill finally does what its text says, and can evolve into a Sovereign skill after a soul-shaking moment.
- Slimes and goblins ascend through Soul Bonds.
- A hidden Arcane Path can be found, brewed, drunk and digested, at the risk of your sanity. Its power survives your death as an Essence your heir can drink.
- Three once-per-life Ascensions end a life in legend.

**Architecture:**
- **Engine:**
  - `jobs.ts`: learning and focusing jobs.
  - `skills.ts`: what each unique skill does, plus evolution.
  - `ascension.ts`: Monstrous Ascension and the three late-life Ascensions.
  - `paths.ts`: Arcane Paths, sanity and essence.
- **Rules:** new `Requires` and `Effects` keys let events gate on and change jobs, paths and sanity.
- **Items:** elixirs and essences are owned items that carry their path and step (built on Plan 5A's inventory).
- **Saves:** go to version 6.
- **UI:** Train gains Jobs and Path groups, Gear gains Vials, and People gains Soul Bonds. Plain styling; the look is Plan 7.

**Tech Stack:** unchanged — TypeScript (strict), React 19, Zustand, Zod 4, Vitest, tsx.

**Specs:** `docs/specs/2026-12-19-power-systems.md` §1 (Monstrous Ascension), §2 (jobs, Level Budget, tiers), §5 (skill tiers, evolution), §6 (Arcane Paths), §9 (Ascensions), §11 (v1 scope); `docs/specs/2026-12-19-systems-design.md` §9 (cheat skills). Plan 5A (`docs/superpowers/plans/2026-12-21-plan5a-gear-items-bosses.md`) describes the code you are extending.

## Changes from Plan 9 (these override anything below that disagrees)

Build order is now 5A → 9A → 5B → 6A → 9B → 6B → 7 → 8 (`docs/specs/2026-12-21-story-driven-lives-design.md`, "Build order").

- **Save version 7, not 6** (9A takes 6): `GameState.version` becomes `7`, `migrateV6` adds this plan's fields.
- **`learn_job`:**
  - It lists jobs from 9A's `jobsOpen(life, content)`.
  - A job needs its `minStats` met (reason `"Needs <Stat> <n>"`) *and* its `minJobLevel`.
  - Advanced and apex jobs get `minStats` too (advanced: primary ≥ 45; apex: primary ≥ 70; tuned by the sim).
  - Class gates: `grand_merchant` needs `minClass: 'merchant'`; `paladin` needs `minStanding` accepted.
- **Monstrous Ascension is removed.** 9A's branching evolution replaces it. Delete from this plan:
  - `life.ascension`
  - the `soul_bond` and `ascend` actions (9A owns `soul_bond`)
  - the slime and goblin stages in `races.json`
  - Task 4 entirely
  - Review Focus 1's `ascend` part
  - the sim's `ascendedPct`
- **Skill evolution's `soul_shaken`** is also set by 9A's evolution.
- **Caster jobs and techniques** require 9A's `awakened`. `silent_casting` is a `magicGift` skill (9A).
- **Arcane Paths need no magic awakening.** Their discovery cards are gated only by their own flags.

## Global Constraints

- **Earlier plans still hold** (engine purity, `Rng` with `rngState` written back, clamps, level budget ≤ 100, 3 action points, dive-only actions, originality).
- **v1 scope (power systems §11) wins over earlier plan notes:**
  - 12 base jobs (already present), 6 advanced, 2 apex.
  - 6 magic schools with circles 1–7. Plan 2 deferred Bulwark, Binding and Mind and circles 8–10 to Plan 5, but the spec's v1 table lists them as later, so they stay out.
  - Martial schools to Grandmaster.
  - 2 Sovereign evolutions.
  - 4 Arcane Paths with Steps 9–5.
- **Jobs:**
  - **New key:** `Requires.minJobLevel: Record<jobId, n>`, with reason `"Needs <Job> <n>"`.
  - **`learn_job {job}`:**
    - Costs 1 action point. Needs an awakened life (a Calling), age ≥ 12, the job's `requires`, and that the job is not already known.
    - Gold: base 50, advanced 200, apex 0 (apex jobs also need the flag `apex_<id>_offered`).
    - The new job starts at level 0, and the level budget still caps the total.
    - Log `"You began training as a <Job>."`.
  - **`focus_job {job}`:** costs 0 action points. Sets `focusJob`. Label `"Focus on <Job> (Lv <n>/<max>)"`.
  - **Advanced jobs (maxLevel 10):**

    | id | needs | primary | caster |
    |---|---|---|---|
    | `spellblade` | swordsman 10, mage 5 | str | yes |
    | `paladin` | swordsman 10, cleric 5 | cha | yes |
    | `ranger` | archer 10, scout 5 | luk | no |
    | `battle_priest` | cleric 10, brawler 5 | mag | yes |
    | `beastlord` | tamer 10, brawler 5 | cha | no |
    | `grand_merchant` | merchant 10, bard 5 | cha | no, a life job |

  - **Apex jobs (maxLevel 5):**
    - `hero` (primary str): needs `apex_hero_offered`, given by an event for a paladin 10 or a spellblade 10 with karma ≥ 50.
    - `sage` (primary mag, caster): needs `apex_sage_offered`, given by an event for a mage 15 with any magic mastery rank ≥ 5.
- **Cheat skills take effect** (they had only text until now). All live in `skills.ts`:

  | skill | effect |
  |---|---|
  | `appraisal_eye` | `checkOdds(life, check, content)` is shown on every check choice |
  | `second_wind` | unchanged |
  | `monster_whisperer` | +15 on boss tricks, and Tamer/Beastlord XP ×1.5 |
  | `infinite_pantry` | happiness never drops below 20 from aging or upkeep; gift costs 0 |
  | `silent_casting` | technique and trial mana costs ×0.5, rounded up |
  | `golden_touch` | every gold gain ×1.25, rounded down |
  | `iron_body` | every health loss ×0.75, rounded up, before armour |
  | `fates_favor` | once per tap, the first failed `luk` check is rerolled |

  `checkOdds = clamp((101 − (dc + 50 − stat − floor(luk/10) − bonus)) / 100, 0.05, 0.95)`, which matches `rollCheck` (natural 96+ pass, ≤ 5 fail).
- **Skill evolution:**
  - A unique skill with `evolvesTo` evolves at `advanceYear` when all of these hold:
    - character level ≥ 60
    - flag `soul_shaken` is set
    - no sovereign skill is owned yet
    - `rollCheck({ stat: 'luk', dc: 60 })` passes
  - The roll consumes `soul_shaken` either way.
  - Success replaces the skill with its sovereign form and logs `"Your <unique> broke open and became <sovereign>."`. Failure logs `"Something in you stirred, then settled."`.
  - `soul_shaken` is set by:
    - Second Wind firing
    - a companion's sacrifice
    - the death of a spouse or child
    - surviving the Crowning
    - recovering from Losing Control
  - **v1 sovereign skills:**
    - `second_wind` → `unending_breath`: Second Wind refills when the player's age crosses a multiple of 10.
    - `appraisal_eye` → `eye_of_verdicts`: keeps the odds display and adds +5 to every check.
- **Monstrous Ascension** (Monstrous races with `ascension` data: slime and goblin in v1):
  - `life.ascension` runs from 0 to 3. Each race's stages are `{ name, skillId, raceLevels: 5 }`.
    - Slime: Ooze Sovereignling, Prismatic Slime, Primordial Slime.
    - Goblin: Greater Goblin, Goblin Warden, Goblin Highlord.
  - **`soul_bond {person}`:**
    - Monstrous player only. Costs 1 action point.
    - Needs a living person with affinity ≥ 80 who is not bonded yet. Sets `person.bonded = true`.
    - Log `"You and <name> named each other. The bond holds."`.
  - **`ascend`:**
    - Costs 1 action point. Needs a next stage, character level ≥ `25 × (stage + 1)`, a living bonded person with power ≥ `50 + 25 × stage`, and room in the level budget for +5 race levels (reason `"No room in your level budget"`).
    - Effects: `ascension + 1`, `raceLevels + 5`, the stage's racial skill (tier `extra`), +5 to the race's highest `statMods` stat (`str` if none), `soul_shaken`.
    - Log `"You ascended: you are now a <name>."`. The header shows the form's name.
- **Arcane Paths:**
  - **Content** `paths.json`: `{ id, name, stat, text, steps: [{ step, title, role, roleTags, ingredients, ritual }] }` for steps 9, 8, 7, 6, 5. Only step 5 has `ritual: true`.
  - **v1 paths:** Chronicler (`mag`), Masked One (`cha`), Gambler (`luk`), Ember (`str`).
  - **State:** `life.path?: { pathId, step, digestion }` and `life.sanity?: 0..100`.
  - **Discovery and recipes:** flags `path_known_<path>` and `recipe_<path>_<step>`, set by events.
  - **Owned vials:** generic items `elixir` and `essence` (slot `vial`) whose owned entry carries `arcane: { pathId, step }`.
  - **`brew {pathId}`:**
    - Costs 1 action point. The next step is 9 with no path, otherwise `step − 1`.
    - Needs `path_known` for that path, the recipe flag, and the step's ingredients in the inventory (consumed).
    - Creates an elixir. Log `"You brewed the <title> elixir."`.
  - **`drink {uid}`:** costs 1 action point.
    - **An elixir:**
      - With no path, it must be step 9: the path starts with digestion 0 and sanity 100, and the flag `on_path` is set.
      - On the same path it must be `step − 1`. A ritual step also needs `ritual_<path>_<step>` (reason `"Needs a ritual"`).
      - Advancing costs `sanity −= floor((100 − digestion) / 2)` and resets digestion to 0.
      - Another path gives `"Your path will not mix"`.
    - **An essence** (only with no path): the path starts at the essence's step, with digestion 0 and sanity 60.
    - Log `"You drank the elixir. You are now <title> of the <Path>."` (or `"You drank the essence. …"`).
  - **Digestion:**
    - `embody` (Train, 1 action point): +10.
    - Resolving an event whose `tags` intersect the current step's `roleTags`: +15.
    - The cap is 100.
  - **Sanity:**
    - +5 per tap while digestion is 100.
    - The new `Effects.sanity` and `Effects.digestion` keys change it from events.
    - At sanity ≤ 0 the chain-only event `path_losing_control` is queued:
      - "Hold on to your name" is a `luk` check at dc 50. Success sets sanity to 30 and `soul_shaken`.
      - Failure is death with cause `lost_control`.
  - **Path power:** `pathBonus = (10 − step) × 4`. It is added to `combatPower` and as a check bonus when the check's stat is the path's stat.
  - **Essence:** `continueAsHeir` gives the heir an `essence` vial of the parent's path and step. The first log gains `" Your parent's power waits in a vial."`.
  - **New `Requires` keys:** `onPath: string[]` (reason `"Needs the <Path>"`), `maxStep: n` (step ≤ n, reason `"Needs Step <n>"`) and `minSanity`/`maxSanity`.
- **Ascensions** (once per life, each with an event and a top-priority ending):
  - **Hero's Calling:**
    - Needs karma ≥ 70, the `hero` job, and the flag `slew_calamity`, which is set when beating a boss of threat Calamity or Cataclysm (`threatRank(boss.power)`).
    - Event `ascend_heros_calling`. Flag `ascended_hero`. Ending `the_hero_who_answered`, priority 90.
  - **Demon Sovereign Crowning:**
    - Needs karma ≤ −70 and `conquered_<id>` for all three dungeons. Event `ascend_crowning` is a `str` check at dc 70.
    - Success:
      - flags `demon_sovereign` and `soul_shaken`
      - old age no longer kills
      - +10 str and +10 mag
      - the header race reads "Demon Sovereign"
    - Failure: death with cause `crowning`. Ending `the_demon_sovereign`, priority 95.
  - **Saint:**
    - Needs Radiance mastery ≥ 6, karma ≥ 60 and age ≥ 40.
    - Event `ascend_saint`. Flag `saint`. Ending `the_saint_of_small_mercies`, priority 85.
- **Versions:** `GameState.version` becomes `6`. `migrateV5` adds `ascension: 0`. `path`, `sanity`, `person.bonded` and `owned.arcane` are optional.

## Review Focus

1. **The level budget at 100:** learning a job at level 0 is allowed at budget 100 but Level Job then shows `"Level budget full"`, and `ascend` refuses with its reason; nothing ever pushes the total past 100. *(Task 2 and Task 4 tests)*
2. **Drinking out of order:** a step 7 elixir on step 9, an elixir of another path, an essence while on a path, and a ritual step without its ritual flag are all refused with their reasons and consume nothing. *(Task 5 test)*
3. **Sanity reaching 0 during an event's effects or on drinking:** Losing Control is queued exactly once even if sanity hits 0 twice in one year, and surviving it does not queue it again. *(Task 6 test)*
4. **An heir of a path holder who also inherits a soul-forged weapon:** both arrive, the first log mentions both in a fixed order, and a heir with full bags still gets both. *(Task 6 test)*
5. **Demon Sovereign and old age:** an ageless ascended life still declines in health with the ageless rule but `checkDeath` never rolls old age; its People still age and die normally. *(Task 7 test)*

---

### Task 1: Schemas and save version 6

**Files:** Modify `src/schemas/content.ts` (`Requires.minJobLevel/onPath/maxStep/minSanity/maxSanity`, `Effects.sanity/digestion`, `Skill.evolvesTo`, `Race.ascension`, `PathSchema`, Item slot `vial`), `src/schemas/state.ts` (`Life.ascension`, `path`, `sanity`, `Person.bonded`, `owned.arcane`), `src/platform/save.ts`, `src/content/index.ts` (+`paths`), `tests/helpers/fixtures.ts` (a fixture path `test_path` with steps 9–5 and a fixture monstrous race with 3 stages); Create `src/content/paths.json` (`[]`); Test `tests/schemas.test.ts`, `tests/platform/save.test.ts`

- [ ] **Step 1: Tests:** a path with a step outside 5..9 fails; a path missing a step fails; `sanity` outside 0..100 fails; a v5 save migrates to v6 with `ascension 0`; `evolvesTo` must name a skill (checker, Task 8).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(schemas): jobs, paths, ascension and save version 6`.

### Task 2: Learning and focusing jobs

**Files:** Create `src/engine/jobs.ts`; Modify `src/engine/conditions.ts` (`minJobLevel`), `src/engine/actions.ts`; Test `tests/engine/jobs.test.ts`

**Interfaces:** Produces `learnableJobs(life, content)`, `jobCost(job)`, actions `learn_job {job}` and `focus_job {job}` (Train sheet group "Jobs", order: learn then focus).

- [ ] **Step 1: Tests:** before the Calling nothing is learnable; base costs 50; advanced shows `"Needs Swordsman 10"` until met; apex is hidden without its offer flag; learning spends 1 point and gold and adds level 0; `focus_job` costs 0 and changes "Work as" to that job; at budget 100 learning works but leveling shows `"Level budget full"`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): learn and focus jobs`.

### Task 3: Cheat skills take effect, and evolve

**Files:** Create `src/engine/skills.ts`; Modify `src/engine/checks.ts`, `src/engine/effects.ts` (gold and health gains/losses go through skill hooks), `src/engine/actions.ts`, `src/engine/year.ts`, `src/engine/boss.ts`; Test `tests/engine/skills.test.ts`

**Interfaces:** Produces `checkOdds(life, check, content): number`, `hasSkill(life, id)`, `adjustGold(life, delta)`, `adjustHealthLoss(life, loss)`, `tryEvolve(life, content, rng)`; `shake(life)` sets `soul_shaken`.

- [ ] **Step 1: Tests:**
  - one test per skill in the table above, each with a fixed rng
  - `checkOdds` agrees with 10,000 `rollCheck` draws within ±0.02
  - evolution passes with level 60, `soul_shaken` and a passing roll, logs and clears the flag
  - a failed roll clears the flag and logs the settle line
  - a second sovereign never happens
  - `unending_breath` refills Second Wind at age 40 after use at 35
  - Second Wind and a companion's sacrifice set `soul_shaken`
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): cheat skills work and can evolve`.

### Task 4: Monstrous Ascension

**Files:** Create `src/engine/ascension.ts`; Modify `src/engine/actions.ts`, `src/engine/people.ts` (`bonded`), `src/ui/screens/LifeScreen.tsx` (header form name via `raceName`); Test `tests/engine/ascension.test.ts`

**Interfaces:** Produces `raceName(life, content)`, `nextStage(life, content)`, actions `soul_bond {person}`, `ascend`.

- [ ] **Step 1: Tests:** Kin players see neither action; bond needs affinity 80; ascend reasons (level, bonded power, budget); a successful ascension adds race levels, skill, stat and the log, and `raceName` returns the form; stage 3 is the last.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): monstrous ascension through soul bonds`.

### Task 5: Arcane Paths — brewing, drinking, digestion, power

**Files:** Create `src/engine/paths.ts`; Modify `src/engine/actions.ts`, `src/engine/resolve.ts` (role-tag digestion), `src/engine/combat.ts`, `src/engine/checks.ts`, `src/engine/conditions.ts`, `src/engine/effects.ts`; Test `tests/engine/paths.test.ts`

**Interfaces:** Produces `nextStep(life)`, `pathBonus(life)`, actions `brew {pathId}`, `drink {uid}`, `embody`.

- [ ] **Step 1: Tests:** every rule in the constraints, each with its exact log and reason. Include the four refusals of Review Focus 2 and that nothing is consumed on a refusal, digestion from a role-tagged event, and `pathBonus` in `combatPower` and in a same-stat check.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): arcane paths, elixirs and digestion`.

### Task 6: Sanity, Losing Control and Essence

**Files:** Modify `src/engine/paths.ts`, `src/engine/year.ts`, `src/engine/resolve.ts`, `src/engine/heir.ts`; Test `tests/engine/sanity.test.ts`, `tests/engine/heir.test.ts`

- [ ] **Step 1: Tests:**
  - sanity recovers +5 per tap at full digestion
  - reaching 0 queues `path_losing_control` once (Review Focus 3)
  - success sets 30 and `soul_shaken`
  - failure kills with `lost_control` and picks its ending
  - the heir receives an essence vial; the first log order is weapon, then essence (Review Focus 4)
  - drinking the essence starts at its step with sanity 60
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): sanity, losing control and inherited essence`.

### Task 7: The three Ascensions

**Files:** Modify `src/engine/ascension.ts`, `src/engine/boss.ts` (`slew_calamity`), `src/engine/death.ts` (`demon_sovereign` never dies of old age); Test `tests/engine/ascensions.test.ts`

- [ ] **Step 1: Tests:** each event becomes eligible exactly at its thresholds and not one point below; the Crowning's success and failure; each ending wins over all non-ascension endings; Review Focus 5.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): hero, demon sovereign and saint ascensions`.

### Task 8: Content and checker

**Files:** Modify `src/content/jobs.json`, `skills.json`, `races.json`, `items.json` (`elixir`, `essence`), `endings.json`; Write `src/content/paths.json`, `src/content/events/power.json`; Modify `tools/content-check.ts`; Test `tests/content.test.ts`

Content (all names ours):
- 6 advanced and 2 apex jobs (table above)
- 2 sovereign skills and 6 racial ascension skills
- slime and goblin ascension stages
- 4 paths × 5 steps; each step has a title, a role, 2–3 role tags, and 1–3 ingredients from Plan 5A materials
- **Events `power_` (≥ 24):**
  - 4 path discoveries, each from a different source: a mysterious club, a forbidden book, a dying stranger, a gambling den
  - 8 recipe events: steps 8–6 of two paths each, plus dungeon-find variants
  - 4 ritual events: step 5, one per path
  - `path_losing_control`
  - 3 church-hunter events: requires `on_path`
  - 3 apex offers
  - 3 Ascension events
- **Role tags on ≥ 15 existing events** (e.g. `gamble`, `deceive`, `study`, `blaze`).
- **Endings (+5):** the three Ascension endings, `the_thing_in_the_bell_tower` (cause `lost_control`), and `a_step_from_godhood` (died at Step 5).
- **Checker rules:**
  - `evolvesTo`, ingredient and job ids exist
  - every path has steps 9–5 exactly once
  - every recipe and ritual flag that a step needs is set by some event
  - every role tag on a step appears on ≥ 2 events
- [ ] **Step 1: Tests:** counts; checker catches a missing ingredient, a recipe flag no event sets, and an orphan role tag.
- [ ] **Step 2:** FAIL. **Step 3:** Write. **Step 4:** PASS, `content OK`. **Step 5: Commit** `feat(content): advanced jobs, sovereign skills, paths and ascensions`.

### Task 9: Simulator

**Files:** Modify `tools/sim.ts`; Test `tests/sim.test.ts`

- **The bot:**
  - learns an advanced job when it can and focuses on it
  - drinks any elixir it brews
  - embodies when digestion < 100
  - always picks "Hold on to your name"
- **Report** `deep: { advancedJobPct, apexPct, sovereignPct, ascendedPct, pathPct, lostControlPct, ascensionEndingsPct }`.

- [ ] **Step 1: Tests (200 lives):** `advancedJobPct > 5`, `pathPct > 1`; all earlier assertions hold.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. Record the 10,000-life line (`apexPct`, `sovereignPct`, `ascensionEndingsPct` may be small but must be > 0 at 10,000; if one is 0, ledger a ruling and the Plan 6B balance item). **Step 5: Commit** `feat(sim): the bot learns jobs and walks a path`.

### Task 10: Jobs, Path, Vials and Soul Bonds on screen

**Files:** Modify `src/ui/components/TrainSheet.tsx` (groups Jobs, Path), `GearSheet.tsx` (group Vials: `drink`), `PeopleSheet.tsx` (group Soul bonds: `soul_bond`, `ascend`), `EventCard.tsx` (odds with Appraisal Eye: `"(<n>%)"` after the label), `LifeScreen.tsx` (path line `"<Path> · Step <n>, <title> · Digestion <d>% · Sanity <s>"` under the header when on a path); Test `tests/ui/power.test.tsx`

- [ ] **Step 1: Tests:** each group appears only when it has options; odds show only with the skill; the path line updates after `embody`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Browser check** at 375×812 with the save backup (`isekai-life/save.bak-plan5b`): learn an advanced job, see odds with Appraisal Eye, ascend a slime, brew and drink a step 9 elixir, continue as an heir and drink the essence.
- [ ] **Step 6: Commit** `feat(ui): jobs, paths, vials and soul bonds`.

---

## Not in this plan

- Bulwark, Binding and Mind schools; circles 8–10 and Grand Rites; Paths 5–9 and Steps 4–0; Martial Paragon and Mythic, and the reigning Mythic NPCs (all later than v1)
- Devourer skills, Kin granting Soul Bonds to monsters, Revenant/Drakeling/Wisp races (later)
- churches as a faction with standing (Plan 6B content may add events only)
- balance of path and ascension rates (Plan 6B)

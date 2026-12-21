# Isekai Life — Plan 6A: Homes, Businesses & Travel

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A peaceful life is a real way to play (power systems §10). You live in a kingdom, travel between six of them, buy a home and property to rent out, build onto it, start and grow a business that rewards your life jobs, and watch your holdings pay or cost you every year. Dungeons now sit in a kingdom, so the road matters.

**Architecture:**
- **Engine:** a new pure `world.ts` (kingdoms, travel, standing, prices), `holdings.ts` (properties, construction, businesses) and a yearly `economy` step in `advanceYear`.
- **Content:** `kingdoms.json` replaces `names.kingdoms`; `properties.json`, `businesses.json`, `events/world.json`.
- **Saves:** go to version 8. The UI gains a World sheet (Travel, Home, Property, Business). Plain styling; the look is Plan 7.

**Tech Stack:** unchanged.

**Specs:** `docs/specs/2026-12-19-systems-design.md` §14 (gold sinks: housing; income: jobs), §6 (activity menus); `docs/specs/2026-12-19-power-systems.md` §1 (`socialStanding` per kingdom), §10 (life-sim jobs are real income); `PRODUCT.md` (properties and construction, businesses, kingdom travel confirmed 2026-12-20). Plan 5B describes the code you are extending.

## Changes from Plan 9 (these override anything below that disagrees)

Build order is now 5A → 9A → 5B → 6A → 9B → 6B → 7 → 8 (`docs/specs/2026-12-21-story-driven-lives-design.md`, "Build order").

- **Save version 8, not 7.** `migrateV7`:
  - It turns 9A's single `life.standing` into `life.standing: Record<kingdomId, -100..100>`, with the current kingdom's value set to the old number.
  - Other kingdoms start at the race family's start value plus `20 × kingdom.standing[family]`.
  - Everything that read `life.standing` reads the current kingdom's entry.
- **Standing tiers and gates are 9A's** (feared / tolerated / accepted). This plan's happiness and quest-gold effects use `standingTier` (feared −2, tolerated 0, accepted +1) in place of the raw −2..2 standing.
- **Property and businesses check 9A's gates:**
  - buying property needs tolerated
  - a business needs accepted (guise counts)
  - the hill manor and one other top property per kingdom need `minClass: 'noble'`
- **Births and travel:** a monster's birth kingdom is the one with the best monstrous standing. Kingdom arrival events read standing tiers.

## Global Constraints

- **Earlier plans still hold.** Engine purity, `Rng`, clamps, the budget, 3 action points, dive-only actions and originality all apply. Every gold gain still goes through `adjustGold` (Golden Touch).
- **Kingdoms:** `kingdoms.json` holds `{ id, name, text, travelCost, priceMod, standing: { kin, beastblood, monstrous } }`, where `priceMod` is 0.8..1.3 and each standing is an int −2..2. The six names are the existing ones: Verdane, Ashmoor, Highvale, Sunreach, Thornwick and the Mistral Coast. `names.kingdoms` is removed.
- **Where you are:**
  - `life.kingdom` holds a kingdom id. Birth picks one uniformly, and `origin.kingdom` stores the id. The birth log keeps showing the name.
  - Heirs start in the parent's current kingdom.
  - Dungeons gain a `kingdom`: Mossgrave Hollow is in Verdane, the Drowned Archive on the Mistral Coast, and Cinderdeep in Ashmoor.
  - Diving needs you to be there, with reason `"In <Kingdom>: travel there first"`.
- **`travel {kingdom}`:**
  - Costs 1 action point. Needs age ≥ 12 (reason `"Too young"`) and `travelCost` gold.
  - Not to the current kingdom, and not during a dive.
  - Log `"You travelled to <name>."`.
  - Guild membership and rank are realm-wide and stay.
- **Prices:**
  - Shop buy prices become `round(price × priceMod)`. Sell prices stay half the base price.
  - Property prices use the same `priceMod`.
- **Standing:**
  - Your race family's standing in the current kingdom changes happiness by `standing` each tap (scaled by step).
  - Quest gold is multiplied by `1 + 0.1 × standing`.
  - At standing −2, the events tagged `hunted` become eligible. They need the new `Requires.inKingdom` / `Requires.standingAtMost`.
- **New `Requires` keys:**
  - `inKingdom: string[]`
  - `standingAtMost: n` / `standingAtLeast: n`
  - `ownsProperty: boolean`
  - `minBusinessLevel: n`
- **Properties:** `properties.json` holds `{ id, name, kingdom, price, upkeep, happiness, rent, upgrades: [string, string, string], text }`.
  - Owned entries are `life.properties: { uid, propertyId, level, unpaid }[]`, at most 5. `level` runs 0..3, `unpaid` 0..2. `uid = 'h' + life.nextHoldingUid`.
  - `life.home?: uid`.
  - **`buy_property {property}`:**
    - Costs 1 action point. Needs age ≥ 18, being in its kingdom, `round(price × priceMod)` gold, and fewer than 5 properties.
    - The first property bought becomes home. Log `"You bought <name>."`.
  - **`upgrade {uid}`:**
    - Costs 1 action point and `floor(price × 0.5 × (level + 1))`. Needs level < 3, and you must be in that kingdom.
    - Label `"<upgrades[level]> at <name> (<cost> gold)"`.
    - Log `"<upgrade label> is finished."`.
  - **`move_in {uid}`:** costs 0 action points and sets `home`.
  - **`sell_property {uid}`:**
    - Costs 0 action points. Gives `floor(0.7 × (price + Σ paid upgrade costs))`.
    - Selling the home clears it. Log `"You sold <name> for <g> gold."`.
  - **Yearly, per year of the tap step:**
    - The home gives `happiness + 2 × level` happiness.
    - Any other property gives `floor(rent × (1 + 0.5 × level))` gold.
    - Every property costs `upkeep`. When gold cannot cover all upkeep, every property not fully paid gets `unpaid + 1`. At 2 it is taken: log `"<name> was taken for unpaid upkeep."`.
    - Paying in full resets `unpaid` to 0.
- **Businesses:** `businesses.json` holds `{ id, name, job, startCost, baseIncome, text }`, where `job` is a life or combat job id.
  - Owned entries are `life.businesses: { uid, businessId, level, years }[]`, at most 3, with `level` 1..5. `uid = 'b' + life.nextHoldingUid`.
  - **`start_business {business}`:**
    - Costs 1 action point. Needs age ≥ 16 and `startCost` gold.
    - Log `"You opened <name>."`.
  - **`manage {uid}`:**
    - Costs 1 action point. Runs `rollCheck({ stat: job.primary, dc: 30 + 10 × level, bonus: floor(jobLevel / 2) })`, where `jobLevel` is the player's level in the business's job (0 if unknown).
    - Success: level + 1 (max 5), log `"<name> grew."`.
    - Failure: gold −`floor(startCost × 0.2)`, log `"A bad season at <name>."`.
  - **`sell_business {uid}`:** costs 0 action points and gives `floor(startCost × level × 0.6)`.
  - **Yearly:**
    - Income is `floor(baseIncome × level × (1 + jobLevel / 30) × rng.int(70, 130) / 100)` for each year of the step.
    - With chance `min(0.5, 0.03 × step)` the chain-only event `business_trouble` is queued (once per tap).
- **Economy log:** one line per tap when anything moved: `"Your holdings earned <a> gold and cost <b>."`.
- **Versions:** `GameState.version` becomes `8`. `migrateV7` (after the 9A and 5B migrations):
  - sets `kingdom` from the stored name (matched by name, else `verdane`)
  - rewrites `origin.kingdom` to the id
  - adds `properties: []`, `businesses: []`, `nextHoldingUid: 1`

## Review Focus

1. **A migrated save whose kingdom name is no longer a kingdom:** it lands in Verdane with a valid id and the birth log text is untouched. *(Task 1 test)*
2. **Broke with three properties:** upkeep that gold cannot cover never makes gold negative, increments `unpaid` on every unpaid property, and takes them on the second missed year, logging each; the home is cleared if taken. *(Task 5 test)*
3. **Mid-dive when a year cannot pass:** no economy runs during a dive (advanceYear throws, Plan 3); income and upkeep for a long-lived race's 10-year tap are applied once per year of the step without float drift. *(Task 5 test)*
4. **Travelling with a pending event or with 0 action points:** travel is blocked like any action; diving a dungeon in another kingdom shows the travel reason, and an active dive saved before this plan (no kingdom check at entry) still continues after migration. *(Task 2 test)*
5. **An heir:** inherits no property or business (they are sold at death into the gold the heir halves) — sale values are added at `finishLife` with a log, so gold is never lost silently. *(Task 5 test)*

---

### Task 1: Schemas, kingdoms and save version 8

**Files:** Modify `src/schemas/content.ts` (`KingdomSchema`, `PropertySchema`, `BusinessSchema`, `Dungeon.kingdom`, new Requires keys, remove `names.kingdoms`), `src/schemas/state.ts`, `src/platform/save.ts`, `src/engine/life.ts`, `src/engine/heir.ts`, `src/content/index.ts`, `src/content/names.json`, `src/content/dungeons.json`, `tests/helpers/fixtures.ts`; Create `src/content/kingdoms.json`, `properties.json` (`[]`), `businesses.json` (`[]`); Test `tests/schemas.test.ts`, `tests/platform/save.test.ts`, `tests/engine/life.test.ts`

- [ ] **Step 1: Tests:** schema bounds (priceMod, standing); a v7 save migrates (Review Focus 1); `newGame` sets `kingdom` to an id and the birth log still reads `"in <Name>."`; the heir keeps the parent's kingdom.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(schemas): kingdoms, holdings and save version 8`.

### Task 2: Travel, standing and prices

**Files:** Create `src/engine/world.ts`; Modify `src/engine/actions.ts`, `src/engine/conditions.ts`, `src/engine/year.ts`, `src/engine/guild.ts` (quest gold), Plan 5A `shopStock`/`buy` prices; Test `tests/engine/world.test.ts`

**Interfaces:** Produces `kingdomOf(life, content)`, `standingOf(life, content)`, `price(life, item|property, content)`, action `travel {kingdom}`.

- [ ] **Step 1: Tests:** travel cost, reasons and log; dungeon gating reason and Review Focus 4; priceMod 1.2 makes a 20-gold item 24; standing −2 lowers happiness 2 per tap and enables a `hunted` fixture event; quest gold × 1.1 at standing +1.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): kingdoms, travel and standing`.

### Task 3: Properties and construction

**Files:** Create `src/engine/holdings.ts`; Modify `src/engine/actions.ts`, `src/engine/conditions.ts`; Test `tests/engine/property.test.ts`

- [ ] **Step 1: Tests:** each property action's costs, reasons and logs; first purchase becomes home; upgrade labels follow `upgrades[level]`; sale value counts paid upgrades.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): homes, property and construction`.

### Task 4: Businesses

**Files:** Modify `src/engine/holdings.ts`, `src/engine/actions.ts`; Test `tests/engine/business.test.ts`

- [ ] **Step 1: Tests:** start, manage success and failure with a fixed d100, level cap 5, sell value, the 3-business cap, and that the job-level bonus enters the check.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): businesses`.

### Task 5: The yearly economy

**Files:** Modify `src/engine/holdings.ts` (`runEconomy(life, content, rng, step)`), `src/engine/year.ts`, `src/engine/death.ts` (`finishLife` sells holdings), `src/content/events/world.json` (`business_trouble`); Test `tests/engine/economy.test.ts`

- [ ] **Step 1: Tests:** Review Focus 2, 3 and 5; the single summary log; Golden Touch applies to income; Infinite Pantry keeps happiness ≥ 20 when upkeep fails.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5: Commit** `feat(engine): rent, upkeep and business income each year`.

### Task 6: Content and checker

**Files:** Write `src/content/kingdoms.json`, `properties.json`, `businesses.json`, `events/world.json`; Modify `endings.json`, `tools/content-check.ts`; Test `tests/content.test.ts`

Content (names ours):
- **6 kingdoms**, each with its own text and standings. At least one has monstrous −2 and one has monstrous +1.
- **12 properties**, two per kingdom, ranging from a 60-gold room above a bakery to a 3,000-gold hill manor. Each has three upgrade labels.
- **8 businesses:**
  - tavern (bard)
  - smithy (smith)
  - farmstead (farmer)
  - trading house (merchant)
  - stables (tamer)
  - fencing hall (swordsman)
  - apothecary (cleric)
  - travelling troupe (bard)
- **Events (≥ 16):**
  - `world_`: one arrival event per kingdom, and 2 `hunted` events
  - `home_`: 4 events (a leaking roof, a neighbour's feud, a housewarming, a fire)
  - `business_`: 4 events, including `business_trouble`
- **Endings (+3):**
  - `the_peaceful_tavern_keeper`: dies of old age owning a tavern at level ≥ 3. Needs the flag `tavern_3`, set when it reaches that level.
  - `lord_of_many_roofs`: owns 4+ properties. Flag `many_roofs`.
  - `the_merchant_prince`: two businesses at level 5. Flag `merchant_prince`.
- **Checker:**
  - property kingdoms, business jobs and dungeon kingdoms exist
  - every kingdom has ≥ 1 property
  - `inKingdom` ids exist

- [ ] **Step 1: Tests:** counts; the checker catches a property in an unknown kingdom and a business with an unknown job.
- [ ] **Step 2:** FAIL. **Step 3:** Write. **Step 4:** PASS, `content OK`. **Step 5: Commit** `feat(content): kingdoms, homes, businesses and world events`.

### Task 7: Simulator

**Files:** Modify `tools/sim.ts`; Test `tests/sim.test.ts`

- **Bot behaviour:**
  - The bot travels to the kingdom of the best dungeon its rank allows when it wants to dive.
  - It buys a home when its gold is ≥ 3 × price.
  - It starts a business matching its focus job at gold ≥ 2 × start cost.
  - It manages when it has spare points.
- **Report:** `economy: { homeOwnerPct, businessPct, travelledPct, repossessedPct, medianPeakGold }`.

- [ ] **Step 1: Tests (200 lives):** `homeOwnerPct > 10`, `businessPct > 5`, `travelledPct > 20`; earlier assertions hold.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS; record the 10,000-life line. **Step 5: Commit** `feat(sim): the bot travels, buys a home and runs a business`.

### Task 8: World sheet

**Files:** Create `src/ui/components/WorldSheet.tsx`; Modify `LifeScreen.tsx` (a fifth footer word, World; current kingdom in the header line), `GearSheet.tsx` (shown prices), `base.css`; Test `tests/ui/world.test.tsx`

- **World sheet** is a dialog named "World". Its groups:
  - Travel (`travel`)
  - Home (`move_in`)
  - Property (`buy_property`, `upgrade`, `sell_property`)
  - Business (`start_business`, `manage`, `sell_business`)
- **Header:** `"<Kingdom> · standing <s>"` and the list of holdings, e.g. `"Room above a Bakery (home, level 1)"` or `"Tavern, level 2"`.

- [ ] **Step 1: Tests:** the five footer words fit (each button has `textContent` and the row has no horizontal overflow in jsdom's layout stub: assert class `footer-row-5`); travel updates the header; buying a property lists it as home.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Browser check** at 375×812 with the save backup (`isekai-life/save.bak-plan6a`):
  - travel to another kingdom
  - buy and upgrade a home
  - start and manage a business
  - age a few years to see the economy line
  - check that the five footer words fit without wrapping
- [ ] **Step 6: Commit** `feat(ui): world sheet for travel, homes and business`.

---

## Not in this plan

- a world map screen, travel events on the road, kingdom wars (Plan 7 draws the map; wars are content later)
- taxes, loans, debt below 0, employees
- property in dungeons or guild halls; founding a guild (Plan 6B content)
- balance of incomes against dungeon gold (Plan 6B)

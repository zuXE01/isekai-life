# Isekai Life — Plan 5A: Gear, Items, Shop & Bosses

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Things you own matter. You buy and sell gear at a shop, equip a weapon, armour and an accessory, drink potions in a dungeon, find items on the floors you clear, and fight named bosses on boss floors instead of rolling past them. A weapon you carry for ten years awakens with a name, grows with you, and passes to your heir.

**Architecture:**
- **Engine:** a new pure `gear.ts` (items, inventory, equipment, `weaponPower`, `effectiveStat`, armour guard, consumables, soul-forging) and `boss.ts` (boss encounters).
- **Combat:** `combatPower` gains `weaponPower` (power systems §10). Checks and the focus job's primary stat read `effectiveStat`, so accessories count everywhere.
- **Actions:** `buy`, `sell`, `equip`, `unequip`, `use_item`, plus `boss_fight` and `boss_trick` on a boss floor.
- **State:** `Life` gets an inventory, equipment slots and an item-uid counter. A dive carries the items it found. Saves go to version 5.
- **Content:** `items.json` (≥ 30 items), `bosses.json` (one per existing boss floor, 19 today), per-dungeon loot lists and soul names.
- **UI:** a Gear sheet (Shop, Sell, Equipment, Potions), items and boss choices in the Dive panel. Plain styling; the look is Plan 7.

**Tech Stack:** unchanged — TypeScript (strict), React 19, Zustand, Zod 4, Vitest, tsx.

**Specs:** `docs/specs/2026-12-19-systems-design.md` §12 (boss floors are scripted, loot), §13 (heirloom item), §14 (economy and items); `docs/specs/2026-12-19-power-systems.md` §7 (weapon types, materials, grades, soul-forged gear), §10 (`weaponPower` in combat power), §11 (v1 scope: all types, 4 grades, soul-forged; relics later). Plan 4 (`docs/superpowers/plans/2026-12-21-plan4-people-party-heirs.md`) describes the code you are extending.

## Global Constraints

- **Earlier plans still hold:**
  - engine purity: no React, Zustand, `window`, `localStorage`, `Math.random` or `Date.now` under `src/engine/**`
  - every random draw goes through `Rng`, with `rngState` written back
  - stat clamps, the level budget ≤ 100, `ACTION_POINTS_PER_YEAR = 3`
  - during a dive only dive actions exist (now Go deeper, Retreat, `use_item`, and the two boss actions), and `advanceYear` throws
  - every name and line of text is original (nothing from BitLife or the reference series)
- **Slots:** `weapon | armor | accessory | consumable | material`. Materials are dungeon drops with no use yet (Plan 5B brews with them); they can be sold.
- **Weapon types:** `sword, greatsword, dagger, spear, axe, hammer, bow, crossbow, staff, wand, grimoire, gauntlets, scythe, whip`. Each weapon names the stat it scales off (`stat`).
- **Materials:** `MATERIALS = ['iron','steel','silversteel','starmetal','dragonbone','aetherite']`, `MATERIAL_POWER = [4, 8, 12, 18, 26, 36]`.
- **Grades (v1):** `GRADES = ['common','fine','rare','heroic']`, `GRADE_BONUS = [0, 3, 7, 12]`. Legendary and Mythic grades, enchantment slots, Realm Relics and Bound Relics are not in v1 (power systems §11).
- **Item** `{ id, name, slot, text, price, shop, minRank?, weaponType?, material?, grade?, stat?, power?, guard?, bonus?, use? }`:
  - A weapon's `power` must equal `MATERIAL_POWER[material] + GRADE_BONUS[grade]` (the checker enforces it).
  - Armour has `guard` 1..10. An accessory has `bonus: { stat, amount }` with amount 1..10. A consumable has `use: Effects` limited to `health`, `mana`, `happiness`.
  - `price` is an int > 0. `shop: true` items are sold in the shop; `minRank` hides an item until the player's guild rank reaches it (no guild counts as below F).
- **Owned items:** `life.inventory: { uid, itemId, years, soulName? }[]`, at most `INVENTORY_MAX = 20`. `uid = 'i' + life.nextItemUid`, then the counter goes up. `life.equipped: { weapon?, armor?, accessory? }` holds uids of owned items of the matching slot.
- **Gear numbers:**
  - `weaponPower(life, content) = item.power + floor(effectiveStat(item.stat) / 10) + soulGrowth`, or 0 with no weapon.
  - `effectiveStat(life, stat, content) = clamp(life.stats[stat] + accessory bonus for that stat, 0, 100)`. `rollCheck` and `combatPower`'s primary stat use it. Karma is never boosted by gear.
  - Armour: any health loss from a floor, a quest, a duel or a boss is reduced by `guard` (never below 1).
  - `combatPower = characterLevel + primary + 5·martial + 5·circle + weaponPower`. The party bonus is still added on top only for dive floors and bosses.
- **Shop actions (0 action points, not during a dive, age ≥ 6, reason `"Too young"`):**
  - `buy {item}`: needs `gold ≥ price` (`"Not enough gold"`) and a free slot (`"Your bags are full"`). Log `"You bought <name>."`.
  - `sell {uid}`: gold `+ floor(price / 2)`; an equipped item is unequipped first. A soul-forged weapon cannot be sold (reason `"It would not forgive you"`). Log `"You sold <name> for <g> gold."`.
  - `equip {uid}`, `unequip {slot}`: logs `"You equipped <name>."`, `"You put away <name>."`.
  - `use_item {uid}`: a consumable, allowed during a dive too. Applies `use`, removes the item, log `"You used <name>."`.
- **Loot:** each floor cleared rolls `rng.chance(min(0.3, 0.08 + 0.01 · floor))`; on success it picks uniformly from `dungeon.loot`. The item goes into `dive.items` with log `"You found <name>."`. Banking (retreat, conquest, Second Wind, a companion's sacrifice) moves found items into the inventory; when the bags are full the rest are sold at half price, log `"Your bags were full, so you sold <name> for <g> gold."`. Dying in the dungeon loses them.
- **Bosses:** `bosses.json` holds `{ id, dungeon, floor, name, text, power, gold, item?, trick: { label, stat, dc } }`. `dungeon.bosses` (floor → name) stays as display data and must match.
  - When the next floor has a boss whose flag `boss_<dungeon>_<floor>` is not set, the Dive panel offers `boss_fight`, `boss_trick` and Retreat instead of Go deeper. Label `"Fight <name> (threat <rank>)"` and the trick's label.
  - `boss_fight`: `score = d100 + combatPower + partyBonus − boss.power`. `≥ 50` win; `20..49` driven back (health −20..−40, minus guard, the dive banks); `< 20` deadly (Second Wind, then party sacrifice, then death — the Plan 4 rules).
  - `boss_trick`: `rollCheck({ stat, dc })`. Success wins; failure is driven back as above.
  - Winning: the floor counts as cleared (deepest floor, reputation, checkpoint as Plan 3), sets the flag, adds `boss.gold` to the dive's loot and `boss.item` to `dive.items`, and logs `"You defeated <name> on floor <n>!"` (the Plan 3 line). A beaten boss's floor resolves as an ordinary floor afterwards.
- **Soul-forging:** at each `advanceYear` the equipped weapon's `years` grows by the tap step. At `years ≥ 10` a weapon without a `soulName` awakens: a name from `names.soulNames` (not one already used in this inventory), log `"Your <item> awakened. You call it <soulName>."`. `soulGrowth = min(15, floor((years − 10) / 2))` for an awakened weapon, otherwise 0.
- **Heirloom:** `continueAsHeir` gives the heir the parent's equipped soul-forged weapon (if any): a new uid, same `itemId`, `years` and `soulName`, equipped. First log gains `" You carry <soulName>."`. Nothing else is inherited.
- **Versions:** `GameState.version` becomes `5`, `CURRENT_VERSION = 5`. `migrateV4` adds `inventory: []`, `equipped: {}`, `nextItemUid: 1` and, on an active dive, `items: []`.

## Review Focus

1. **A version 4 save mid-dive:** it loads as version 5 with an empty inventory, the dive continues, and retreating banks gold with no items. *(Task 1 test)*
2. **Bags full while banking a dive:** with 19 items and 3 found, one lands and two are sold at half price with the log line; nothing is lost silently. *(Task 4 test)*
3. **A boss floor after a reload:** a dive saved one floor before a boss shows the boss choices after reload; a boss beaten in an earlier life of a different character does not count (flags are per life); a beaten boss never returns. *(Task 4 test)*
4. **Selling or losing equipped gear:** selling an equipped item clears the slot; combat power drops back; a soul-forged weapon cannot be sold. *(Task 3 test)*
5. **An heir inherits a weapon whose item id is no longer in content:** heir creation skips unknown items instead of throwing; loading a save with an unknown item id drops that item with a console warning in the store, never a crash. *(Task 5 test)*

---

## File Structure

```
src/
  schemas/content.ts    ItemSchema, BossSchema, Dungeon.loot, NameLists.soulNames
  schemas/state.ts      Life.inventory/equipped/nextItemUid; dive.items; version 5
  platform/save.ts      CURRENT_VERSION 5; migrateV4
  engine/gear.ts        NEW: MATERIALS, GRADES, weaponPower, effectiveStat, armorGuard, addItem, soul-forging
  engine/boss.ts        NEW: bossAhead, resolveBossFight, resolveBossTrick
  engine/combat.ts      combatPower + weaponPower; floors use guard
  engine/checks.ts      rollCheck uses effectiveStat
  engine/actions.ts     buy, sell, equip, unequip, use_item, boss_fight, boss_trick; loot; banking items
  engine/year.ts        soul-forging tick
  engine/heir.ts        heirloom
  content/items.json, bosses.json   NEW; dungeons.json + loot; names.json + soulNames; events/gear.json NEW
  tools/content-check.ts  item/boss rules
  tools/sim.ts          bot buys and equips; gear report
  ui/components/GearSheet.tsx  NEW; DivePanel + items + bosses; LifeScreen footer
```

---

### Task 1: Item and boss schemas, save version 5

**Files:** Modify `src/schemas/content.ts`, `src/schemas/state.ts`, `src/platform/save.ts`, `src/engine/life.ts`, `src/content/index.ts`, `src/content/dungeons.json`, `src/content/names.json`, `tests/helpers/fixtures.ts`; Create `src/content/items.json` (`[]`), `src/content/bosses.json` (`[]`); Test `tests/schemas.test.ts`, `tests/platform/save.test.ts`

**Interfaces:**
- Produces: `ItemSchema`, `Item`, `SlotSchema`, `BossSchema`, `Boss`; `Content.items`, `Content.bosses`; `Dungeon.loot: string[]`; `NameLists.soulNames: string[]`; `Life.inventory`, `Life.equipped`, `Life.nextItemUid`; `dive.items: string[]`; fixtures `makeItem(over)`, fixture content with 4 items (an iron sword `power 4 stat str`, a steel shirt `guard 3`, a luck charm `bonus {luk, 5}`, a healing draught `use {health 30}`) and one boss on `test_cave` floor 5.

- [ ] **Step 1: Tests:** a weapon without `weaponType` fails; armour without `guard` fails; a consumable `use` with `str` fails; `minRank` must be a rank; a boss with `floor` outside its dungeon fails; a v4 save (with and without a dive) migrates to v5 with the new fields; `newGame` starts with an empty inventory and `nextItemUid 1`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement (slot-specific fields via `.superRefine`). Update migration tests to expect version 5. **Step 4:** PASS (full suite).
- [ ] **Step 5: Commit** `feat(schemas): items, bosses and save version 5`.

### Task 2: Gear engine

**Files:** Create `src/engine/gear.ts`; Modify `src/engine/combat.ts`, `src/engine/checks.ts`, `src/engine/actions.ts` (quest/duel/floor health loss); Test `tests/engine/gear.test.ts`

**Interfaces:**
- Produces: `MATERIALS`, `MATERIAL_POWER`, `GRADES`, `GRADE_BONUS`, `INVENTORY_MAX = 20`, `itemOf(owned, content): Item | undefined`, `equippedItem(life, slot, content)`, `weaponPower(life, content): number`, `effectiveStat(life, stat, content): number`, `armorGuard(life, content): number`, `reduceLoss(loss, life, content): number` (= `max(1, loss − guard)` for loss > 0), `addItem(life, itemId): { life, added: boolean }`.

- [ ] **Step 1: Tests:** no weapon → 0; iron sword with str 37 → `4 + 3 = 7`; the luck charm lifts `effectiveStat(luk)` by 5 and is clamped at 100; karma ignores accessories; guard 3 turns a 15-point loss into 12 and a 2-point loss into 1; `combatPower` rises by `weaponPower` after equipping; `rollCheck` with the charm passes a check that fails without it (fixed d100 via a stub rng); `addItem` refuses the 21st item.
- [ ] **Step 2:** FAIL. **Step 3:** Implement; quests, duels and floors pass health loss through `reduceLoss`. **Step 4:** PASS (full suite; existing combat tests unchanged with no gear).
- [ ] **Step 5: Commit** `feat(engine): weapons, armour and accessories count in combat and checks`.

### Task 3: Shop and inventory actions

**Files:** Modify `src/engine/actions.ts`; Test `tests/engine/shop.test.ts`

**Interfaces:**
- Consumes: Task 2.
- Produces: actions `buy {item}`, `sell {uid}`, `equip {uid}`, `unequip {slot}`, `use_item {uid}`; `AP_COST` 0 for all five; `shopStock(life, content): Item[]` (shop items with `minRank` met, in content order).
- Menu order: after the people actions: buy (per stock item, label `"Buy <name> (<price> gold)"`), sell (per owned item, `"Sell <name> (<half> gold)"`), equip (per unequipped weapon/armour/accessory, `"Equip <name>"`), unequip (per filled slot, `"Put away <name>"`), use_item (per consumable, `"Use <name>"`).

- [ ] **Step 1: Tests:** age 5 sees buy disabled `"Too young"`; buying spends gold, adds uid `i1` then `i2`, logs; 19 gold cannot buy a 20-gold item; full bags give `"Your bags are full"`; selling an equipped weapon clears `equipped.weapon` and pays half; a soul-forged weapon's sell option is disabled with `"It would not forgive you"`; equip replaces the previous item in that slot; `use_item` heals 30 (capped 100) and is offered during a dive while buy/sell/equip are not; all five cost 0 action points and still work at 0 points; a `minRank: 'C'` item is hidden for an F-rank member and shown at C.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (update the dive-only-actions test to include `use_item`).
- [ ] **Step 5: Commit** `feat(engine): shop, selling, equipment and potions`.

### Task 4: Loot and boss floors

**Files:** Create `src/engine/boss.ts`; Modify `src/engine/actions.ts` (floors, banking, dive options); Test `tests/engine/boss.test.ts`, `tests/engine/loot.test.ts`

**Interfaces:**
- Consumes: Task 2 (`reduceLoss`), Plan 4 (`partyBonus`, sacrifice).
- Produces: `bossAhead(life, content): Boss | undefined`; `resolveBossFight(life, content, boss, rng)` and `resolveBossTrick(...)` returning `{ kind: 'win' } | { kind: 'driven'; healthLoss } | { kind: 'deadly' }`; actions `boss_fight`, `boss_trick` (0 action points, only during a dive with a boss ahead); `bankDive` moves `dive.items`.

- [ ] **Step 1: Tests:**
  - loot: with `rngState` chosen so the chance passes, clearing floor 1 adds a `test_cave` loot item to `dive.items` with the log; retreat moves it to the inventory; dying loses it; 19 owned + 3 found → 1 kept, 2 sold with the exact log.
  - bosses: at floor 4 of `test_cave`, options are exactly `boss_fight`, `boss_trick`, `dive_retreat`, `use_item…`; a won fight sets `boss_test_cave_5`, adds gold and item, logs the Plan 3 line and advances to floor 5; a driven-back fight banks the dive with reduced health; a deadly fight uses Second Wind, then a companion, then kills (`deathCause 'dungeon'`); the trick uses its stat check; after the flag is set floor 5 resolves normally in a later dive; a reload (serialize → deserialize) one floor before keeps the boss options.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. Remove the Plan 3 auto-defeat of bosses on clearing their floor. **Step 4:** PASS (full suite; adjust Plan 3 tests that expected auto-defeat to beat the boss through `boss_fight`).
- [ ] **Step 5: Commit** `feat(engine): dungeon loot and boss fights`.

### Task 5: Soul-forging and heirlooms

**Files:** Modify `src/engine/gear.ts`, `src/engine/year.ts`, `src/engine/heir.ts`, `src/store/game.ts` (drop unknown items on load); Test `tests/engine/soul.test.ts`, `tests/engine/heir.test.ts`, `tests/store/game.test.ts`

**Interfaces:**
- Produces: `soulGrowth(owned): number`; `ageGear(life, content, step, rng)` called by `advanceYear` after aging; heirloom in `continueAsHeir`.

- [ ] **Step 1: Tests:** an equipped weapon gains `step` years per tap, an unequipped one does not; at 10 years it awakens with a fixture soul name and the exact log; `soulGrowth` is 0 at 11 years, 1 at 12, capped 15 at 40+; an elf's 10-year tap awakens a weapon in one tap; the heir gets the equipped soul weapon (new uid, same years and name, equipped) and the first log ends `" You carry <soulName>."`; a parent with no soul weapon passes nothing; an heirloom whose `itemId` is missing from content is skipped; a saved life holding an unknown item id loads with that item removed.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** `feat(engine): soul-forged weapons and heirlooms`.

### Task 6: Content and checker

**Files:** Write `src/content/items.json`, `src/content/bosses.json`, `src/content/events/gear.json`; Modify `src/content/dungeons.json` (`loot`), `src/content/names.json` (`soulNames`), `src/content/endings.json`, `tools/content-check.ts`; Test `tests/content.test.ts`

Content (all names original):
- **Items ≥ 30:** ≥ 18 weapons covering all 14 weapon types, iron to dragonbone, common to heroic (prices: `power² + 10`, rounded to 5); 4 armours (guard 2, 4, 6, 9); 3 accessories (+5 cha, +5 luk, +8 mag); 4 consumables (Healing Draught +30 health 25 gold, Mana Tonic +10 mana, Strong Draught +60 health 80 gold, Sweet Cake +10 happiness); ≥ 6 materials (for Plan 5B) as loot only.
- **Bosses:** one per entry in every `dungeon.bosses` (19 today), boss `power = floor·dangerPerFloor + 20`, `gold = goldPerFloor · floor · 3`, each with a fitting trick (e.g. the Fungal Matron: `"Hold your breath and cut the stalk"`, `str` dc 40). Every 15th-or-final floor boss drops a heroic weapon.
- **Loot:** each dungeon 4–8 item ids, deeper dungeons better grades and materials.
- **soulNames ≥ 20.**
- **Events `gear_` ≥ 6:** a blacksmith's apprentice, a pawnbroker, a weapon that hums at night (requires a soul-forged weapon via a new flag `soul_forged` set on awakening), a thief in the inn, a merchant caravan, a rusted blade in a well.
- **Endings +2:** `"bound_to_the_blade"` (dies holding a soul-forged weapon with `years ≥ 30`; requires flag `soul_forged_30` set at that point) and `"the_dragon_collector"` (owns ≥ 3 heroic items; requires flag `heroic_hoard`, set by `addItem` when true).
- **Checker:** every loot, boss item and shop id exists; weapon power matches the formula; every `dungeon.bosses` floor has exactly one boss with the same name and vice versa; item and boss names are unique; prices > 0.

- [ ] **Step 1: Tests:** counts above; the checker reports a weapon with wrong power, a missing loot id, and a boss/dungeon name mismatch (each by id).
- [ ] **Step 2:** FAIL. **Step 3:** Write content and rules. **Step 4:** PASS, `npm run content:check` reports `content OK`.
- [ ] **Step 5: Commit** `feat(content): items, bosses, loot and gear events`.

### Task 7: Simulator

**Files:** Modify `tools/sim.ts`; Test `tests/sim.test.ts`

- The bot, when not diving and with gold ≥ 2 × price, buys the best shop weapon it can (highest power) and equips it; buys armour the same way; carries up to 2 Healing Draughts and uses one in a dive when health < 40; prefers `boss_fight` when `combatPower + partyBonus ≥ boss.power + 10`, else the trick if its stat ≥ 50, else retreats.
- Report gains `gear: { equippedPct, medianWeaponPower, soulForgedPct, bossesBeaten }`.

- [ ] **Step 1: Tests (200 lives, seed 1):** `equippedPct > 30`, `soulForgedPct > 0`, `bossesBeaten > 0`; earlier assertions still hold.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS; run `npx tsx tools/sim.ts --lives 10000 --seed 1` and record the gear line in the ledger.
- [ ] **Step 5: Commit** `feat(sim): the bot shops, equips and fights bosses`.

### Task 8: Gear sheet, dive items and bosses on screen

**Files:** Create `src/ui/components/GearSheet.tsx`; Modify `src/ui/screens/LifeScreen.tsx`, `src/ui/components/DivePanel.tsx`, `src/ui/base.css`; Test `tests/ui/gear.test.tsx`

- **Footer:** a row of four plain-word buttons (Train, Adventure, People, Gear) above a full-width Age +1 (the Plan 7 layout's skeleton). Gear is disabled when busy.
- **Gear sheet:** a dialog named "Gear" (ActionSheet) with groups Shop (`buy`), Equipment (`equip`, `unequip`), Potions (`use_item`), Sell (`sell`). Header: gold, `"Power <p>"`, and the equipped line `"Weapon: <name or none> · Armour: … · Accessory: …"`, soul-forged weapons shown as `"<soulName> (<item name>)"`. The result line after an action, as in the other sheets.
- **Dive panel:** `"Found: <names>"` when `dive.items` is not empty; `Use <potion>` buttons; on a boss floor the boss's name and text, the fight and trick buttons, and Retreat.

- [ ] **Step 1: Tests:** Gear opens and lists stock with prices; buying shows the result line and the new gold; equipping changes the header's Power; the dive panel shows a found item after a stubbed loot roll; a boss ahead shows its two choices; Age +1 is full width (has class `age-plate`).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS (full suite).
- [ ] **Step 5: Browser check** at 375×812, backing up the live save under `isekai-life/save.bak-plan5a` and restoring it after: buy and equip a weapon, see power rise, dive and find an item, beat or flee a boss, drink a potion mid-dive, see a weapon awaken on an elf after a tap.
- [ ] **Step 6: Commit** `feat(ui): gear sheet, loot and boss choices`.

---

## Not in this plan

- Legendary and Mythic grades, enchantment slots, crafting, Realm Relics and Bound Relics (later than v1, power systems §11)
- brewing with materials and elixirs (Plan 5B)
- a portrait or item art (Plan 7)
- shop prices by kingdom (Plan 6A)
- balance of loot and boss numbers beyond keeping the sim green (Plan 6B)

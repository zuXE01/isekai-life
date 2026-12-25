# Automatic ability evolution

The system runs locally. It uses the same evidence and tie breakers on every device and never advances the game's random stream. Specializations are attached to the current life. Rarity, learned abilities, racial forms and the existing Unique to Sovereign evolution remain independent.

## Data flow

1. After an action resolves, `observeAction` records one point for eligible activities survived. A story choice requiring a known technique awards one field point through `observeTechnique`, even if it names multiple techniques. Free equipment changes, retreat and pushing deeper give no points.
2. The first qualifying school at rank one or higher binds a magic or martial track. Field practice in Train uses the first known technique in catalog order for that school and spends one AP plus its adjusted mana cost. Practice does not advance mastery. School study advances mastery normally.
3. At age-up, `advanceGrowth` selects the eligible track with the most points above its next threshold. Ties follow signature skill, magic, martial arts, then sword style. The more frequent activity wins. On an exact split the first activity wins stage I and the existing specialization wins stage II.
4. The Abilities panel and chronicle read the resulting specialization. Checks and combat derive effects from the fixed table in `src/engine/adaptation.ts`. A stored record cannot supply executable effects or arbitrary bonus values.

| Track | Study | Field |
|---|---|---|
| Signature skill | Job work gives Silver Tongue for Charisma | Quests give Fortune Sense for Luck |
| Magic | School study gives Clear Mind for Magic | Practice gives Spell Surge for combat |
| Martial arts | School study gives Rooted Stance for Strength | Practice gives Counterstep for combat |
| Sword style | Duels give Mirror Blade for duels | Hunts and dungeon entries give Rending Arc for expeditions |

Sword effects require an equipped sword or greatsword at resolution. The signature skill follows its existing Sovereign successor. Missing sources provide no bonus.

## Balance contract

- One permanent specialization per track, two stages at four and ten cumulative observations. Each track stops recording at ten. Stage II replaces stage I, including when the branch changes.
- One automatic specialization per age-up with two in-game years between awards. A long-lived character skipping years gets no extra awards. Existing story and Sovereign unlocks have independent rules.
- Each stage contributes one flat point. Combined combat benefits stop at four, including conditional sword effects. Stat checks get at most two. No multipliers, new turns, mana refunds or automatic wins.
- Old saves begin with no observations. Heirs start fresh. The optional growth object in `src/schemas/state.ts` rejects unrecognized fields and out-of-range stages or counters.

When extending the table, add observations only for actions with a cost or a resolved story choice. Keep the final caps in combat and checks. Run `npm test -- tests/engine/adaptation.test.ts tests/sim.test.ts` and verify the progression distribution before changing thresholds.

## School years and career actions

Passive school XP stops at a ready trial. It never binds a track or awards evidence. Paid work can contribute to signature growth. Unpaid class training does not count as paid work. Train and qualifying story choices show the binding before the player spends an action. The latest eight breakthroughs remain available in Abilities.

Every school with a learned technique has a field route through Practice in Train. Tide, Gale and Stone also have field choices in the cellar, ferry and wedding scenes in `src/content/events/lessons.json`. Ordinary solutions do not add field evidence.

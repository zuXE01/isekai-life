# Isekai Life · QA retest

**Hold release until the background ageing defect is fixed.** Tested ea250a1 plus the six local changes in actions, ActionSheet, TrainSheet, LifeScreen and the story and training tests. This is a follow-up to [the first QA pass](qa-gameplay.md). Only temporary browser saves and in-memory engine states were used.

## Results

- 526 of 526 tests passed in 74 files with npm test -- --reporter=dot --maxWorkers=4. The previous run had 514 passes and one failure.
- npm run content:check and npm run build passed. Vite flagged the 915.01 KB minified main script, 239.75 KB compressed.
- npm run sim -- --lives 200 --seed 42 completed. Median death age 75.5, median 64 taps, maximum 119. Median highest school rank was zero. 12.5% reached rank three or above. This sample includes characters without eligible schools. It cannot establish the cause of low mastery.
- No physical-device tests, native save checks or fresh 10,000-life balance run in this pass.

## Open defect · High priority · Plan 14

Both reproductions use Corin, slot 1 at age 26 in docs/design/playtest.html.

1. **430×932 large text.** Open Train, expand Browse locked schools, then Train Magic. Escape leaves Train open. Shift+Tab four times passes Strength, the catalog and Close, then focuses Age +10. Enter advances to 36 and refills AP from two to three.
2. **375×812 compact.** Open Gear. Focus remains on the dashboard Gear button. Tab twice through World to Age +10. Enter advances to 36.

Treat this as a shared dialog issue. Add both browser paths to regression tests. Focus must stay inside the top panel, and background commands must not change age or AP. Test Escape, return focus and mandatory story choices separately.

## School and training findings

| Prior finding | Result |
|---|---|
| Q2 · Artwork inventory | Resolved. The art test passes and the PNG inventory check found zero missing paths. |
| Q3 · Secondary practice disappears | Visibility fixed. The other technique stays listed, disabled with the bound school named. The first Study still binds a school without advance warning. |
| Q4 · Annual XP and standing | The standing message now names the threshold and current value. At 39 the action was blocked and at 40 it was available. Automatic XP remains a proposed feature. |
| Q5 · Training feedback | Still open. Magic gained six and one AP was spent. The result appears in the chronicle behind Train. |
| Q6 · Evolution measurement | Still open. The simulation reports mastery but lacks a branch and stage breakdown. |

**Controlled retest.** Start seed 42 at age 26, awakened, standing 40, three AP, 30 mana, Flame and Tide rank one at zero, Ember Spark and Water Bead known. Age a human by one year and a dwarf by ten. Both meters stayed at zero for both characters. In separate manual tests, study Flame then Tide and reverse the order. Both meters reached 15 each way. Only the first school gained a specialization observation. This is consistent with the current single-source rule.

**New copy issue.** All nine locked schools were listed correctly. The awakened catalog hint groups teachers, discoveries and academy events under age eight. The two academy cards start at 12. All 17 school-learning event definitions end at 500. Suggest separate age guidance for academy entry and a check for late-life availability before recommending these events.

## Recommended order

Address the shared dialog defect first. Then show action results inside Train and explain binding before the first study. Keep annual school XP and promotion policy subject to approval. No gameplay or test code changed during this retest.

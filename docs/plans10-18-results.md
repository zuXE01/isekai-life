# Isekai Life · Plans 10–18

## What changed

| Plan | Player-visible behavior and implementation choices |
|---|---|
| 10 | Every eligible learned school gets 10 mastery XP per elapsed year, including decade jumps. Magic begins at five and martial schools at six. Progress stops at 100 until you take the trial. Passive years never choose a specialization. |
| 11 | Combat class, paid job and social standing are independent. The mapping uses the existing 15 combat routes as classes and Merchant, Smith, Farmer, Bard and Grand Merchant as professions. Class training pays no wages. With no profession, contract work can still pay for a combat route. This interpretation preserves legacy income. Career version 1 converts the old focus on use and retains inactive progress. |
| 12 | Train and story choices warn before binding. Abilities keeps eight recent breakthroughs. A remembered ancestor can pass down the story of the latest breakthrough while an heir starts with fresh evidence. |
| 13 | The Empty Bench and River School follow a classmate from shared notes through a trial and a later dedication. Low standing changes the setting. Other active stories can delay the next encounter. |
| 14 | Dialogs trap keyboard focus and restore it on close. Mandatory encounters keep background actions unavailable until resolved. |
| 15 | Inventory tests check normalized provenance paths and require the 24 school icons, school landscapes and kingdom travel scenes specified by the art check. |
| 16 | Low standing allows self-study. Previewing costs nothing. Train shows rates, trial readiness and why another school cannot take an occupied specialization slot. |
| 17 | Resources, AP costs, results and save retry stay accessible during repeated actions. XP messages reflect actual gains at the cap. |
| 18 | Tide, Stone and Gale dilemmas have ordinary solutions, technique choices and later consequences. Reports separate eligible lives, binding, evidence, awards, branch changes and ready awards by track and age step. |

## Verification

542 tests passed across 75 files. Content validation, web build and Capacitor sync for Android and iOS passed. The largest JavaScript bundle was 938.74 kB before gzip. Physical device checks, signed mobile packages and live billing and ads remain open. This machine lacks the Android SDK and Java. iOS packaging requires macOS.

In the [school comparison](design/schools.html) on the development server, aging ten years gave Flame its remaining 10 XP and Tide 100 at both standing levels. Only the student who practiced Ember Spark received Spell Surge. Both trials remained manual. Keyboard checks covered wrapping and restoring focus and preventing Gear interactions from aging the character.

The [200-life run](sim-plans10-18.txt) on seed 42 had a median lifespan of 74 and median 58.5 taps. All 14 new cards appeared. The simulator now practices abilities and pursues contracts more deliberately, so differences from the [earlier QA run](qa-gameplay-retest.md) reflect both gameplay and bot behavior.

The [interim balance run](balance-plans10-18.md) missed rank A and four school cards. The year transition discarded school story flags. The fix preserves those flags and regression tests exercise the full age transition.

The [school rerun](balance-school-years.md) reached all school cards but missed two inherited tales and recorded one life at the simulator limit. The cause of that particular timeout was not isolated. The four fourth-generation Earth myths now have a weight of 2.5 instead of 0.35. The [promotion-first experiment](balance-legacy-stories.md) fell short of rank A and missed dungeon completion in the 200-life test. The final bot returned to contracts before promotion and prioritizes contracts at rank B.

The [final balance report](balance-plans-final.md) passed all 23 targets on seed 1 across 10,000 lives. Zero stuck lives, 60 median taps, 28 endings, 53.97% reaching mastery rank 3+, and 1.16% reaching guild rank A or higher. Only the three documented rare events went unseen. These results describe the simulator's strategy and do not predict individual player outcomes.

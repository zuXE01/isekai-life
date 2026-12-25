# Plan 11 · Class and work

Implemented · [Build results](../../plans10-18-results.md) The current life.class stores social standing. The age-12 Calling grants a job, and several jobs also represent combat identities. Keep the existing social field so saves and story conditions remain valid.

| Player sees | Example | Controls |
|---|---|---|
| Social status | Commoner | Society events and heraldry |
| Adventuring class | Spellblade | Training route, techniques and class trials |
| Job | Smith | Work actions, wages and career stories |

## Proposed rules

- At the Calling, reveal class potential and allow a choice among eligible classes or defer. Starting paid work is independent. An unemployed mage keeps magic. A smith can change class without losing work experience.
- Start with a small set of existing combat routes. Keep advanced requirements such as swordsman and mage proficiency for Spellblade. Class training uses its own action and never pays wages. Only one paid job is active. Preserve learned routes on switching and prevent double bonuses.
- Keep Paths, guild ranks and monster evolution independent. Monsters retain no human social status. A merchant by occupation does not gain merchant social standing automatically.
- Before coding, inventory every job ID and consumer in jobs.json, jobs.ts, year.ts, actions.ts, economy, story conditions, ascension, adaptation, endings and the simulator. Present a mapping of class, profession and mixed roles for approval. Decide explicitly how paid combat work such as mercenary contracts should work.

## Migration and acceptance

Version the conversion. Preserve old levels and unlocks, route the old focus to its matching slot, and retain existing income for legacy combat workers through a proposed paid guild role pending mapping approval. Never silently assign new wages. Preserve pending choices, dives, schools, bloodline and growth. Test migration twice and compare results.

Show class and job on separate profile lines. Keep social status available without crowding the chronicle. Test a working mage, an unemployed fighter, a monster, a legacy dual-route hero and an heir. Check job switches, class promotion, income, class-gated choices, skill checks and save round trips independently.

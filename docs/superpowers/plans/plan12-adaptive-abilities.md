# Plan 12 · Make evolving abilities understandable

Implemented · [Build results](../../plans10-18-results.md) Extend the existing local engine described in ../../ability-evolution.md. Preserve its deterministic behavior, observation thresholds, cooldowns, combat caps and save validation. No external AI service or replacement engine.

## Proposed player experience

1. In Abilities, explain which school is bound and why. Show study and field counts, the next threshold and what kinds of actions contribute. Explain that the leading branch can change.
2. Before a first qualifying action, disclose which school it will bind. If the player knows multiple schools, show the consequence before spending AP. Annual school XP never selects a source or a branch.
3. On evolution, show the old and new technique, the evidence that mattered and the exact mechanical effect. Example copy for a field-led mage — “You kept casting under pressure. Spell Surge I adds 1 combat power.”
4. Keep a short history in the current life. An heir may read a predecessor's story without inheriting growth points.

## Integration after approval

Use one read-only explanation function shared by Abilities and Train. Read the same definitions as src/engine/adaptation.ts. Record confirmed changes only once after advanceGrowth. If Plan 11 proceeds, map paid work to the current signature evidence and decide class-training evidence explicitly. Never count one action twice.

Test the four and ten observation thresholds, exact ties, a stage II branch change, two-year cooldown, one award per decade tap, unavailable sources, sword removal, old saves and heirs. Compare identical action histories before and after displaying hints. RNG and combat results must match. Defer procedural skill generation and new power tiers for separate approval.

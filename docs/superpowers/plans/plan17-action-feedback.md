# Plan 17 · Show results where players spend actions

Implemented · [Build results](../../plans10-18-results.md) · Medium · [QA Q5](../../qa-gameplay.md)

1. Add a compact AP counter and relevant resources to the existing TrainSheet header. Show costs before activation. Keep the Close control reachable at large text sizes.
2. After the store confirms a successful action, display one concise result inside the sheet. Example — “Mage +45 XP · +14 gold · 2 AP left”. Derive actual changes from the resolved state. Announce the result once through a polite live region.
3. Preserve scroll position and focus for repeated study. At zero AP, explain how to continue. A rejected action or failed save must not show a success message. Keep the existing chronicle entry without duplicating it.
4. Retest both sample sizes using Mage work, stat training, a mana-costing drill, a failed trial and a free job focus change. Test rapid taps and keyboard activation with Plan 14.

**Pass when** players can state what changed and how many actions remain without closing Train. No overlap, duplicate announcements or extra AP charges. Extend to other sheets only after checking the pilot.

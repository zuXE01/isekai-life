---
version: 1
slug: "src-ui"
primary_target: "src/ui"
related_targets: []
---

# Surface brief: Isekai Life app (all game screens)

Scope: the whole mobile app UI — main menu, character creation, profile, life dashboard, year/event cards, career & education, relationships & family, properties & construction, kingdom & world, inventory & economy, settings & saves.
Mode: Experience (the life itself leads; chrome recedes), with Operate discipline on dense menus.
Audience and job: see PRODUCT.md (casual phone players, one hand, story first).
Constraints: React 19 + plain CSS; portrait 360–430 px wide; pixel art supplied by the user + codixel; placeholders marked as such; 44 px touch targets; no colour-only meaning; reduced motion.
Open decisions: final display face; exact charge set per school/race/job; tab bar contents once Plans 3–6 land.

## Direction contract

THESIS: A life is a coat of arms being earned. The dashboard's centre is the player's pixel shield; every milestone (Calling, school rank, guild rank, marriage, property, title) adds or changes a charge, so the life grows visibly in one emblem. It refuses the category default of a status window full of bars and a settings-style list.

OWN-WORLD: Heraldic tinctures as the whole palette: night-sable ground (#15121c), azure (#2747a8), gules (#b8282f), vert (#2f7d4a), purpure (#6b3fa0), and the two metals or (#e8b532) and argent (#e9eef2). Rule of tincture is the contrast rule: colour sits on metal or metal on colour, never colour on colour. Hard-edged pixel shapes, crisp 2–4 px borders, no gradients, no glow. Each menu owns one tincture field. Stats in a fixed ledger with tabular numerals. Progress fills as a field being painted, not a generic bar. Every tab carries its plain word.

STORY: The player opens the app and sees their shield and name; reads the last years in the chronicle; taps Age +1 with the thumb; an event card arrives in the same heraldic language; milestones visibly alter the shield; at death the full arms become the ending's crest and join the bloodline roll.

FIRST VIEWPORT: Portrait phone. Top: name in display face, race · Calling · title line, age at right. Centre: the shield at about 200 px, pixel-crisp. Under it the life line from birth to expected death with a "now" marker. Then the four-cell stat ledger. Then the chronicle (last years, year numbers in or). Bottom thumb zone: plain-word tab row in tinctures, then the full-width or Age +1 plate with action-point pips.

FORM: Living coat of arms (heraldry and rolls of arms in pixels); grounded list position 6 of 7; seed:185275e70bb2c6cb. Raises kept from declined challengers: plain-word wayfinding (streetwear tags), fixed tabular ledger (forge), tincture-count discipline (riso), one unbroken life line (step row), progress as material (leather).

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

# Arcane Path tarot cards (preview)

- `source/*.png`, I to V: portraits generated 2026-12-25 and 2026-12-26 with gpt-image-2.5-sunburst (ElevenLabs), text prompts only; no reference image was uploaded.
- `source/*.png`, VI to XVI: supplied by the project owner on 2026-12-26, made from `PROMPTS.md`. The image tool was not recorded. Eternal Arcana was trimmed from 3:4 to 2:3.
- `*.png`: finished cards, 1160x2000. Frame, sigils and lettering (Cinzel) are drawn by `build.mjs`.
- Rebuild: `node art/previews/tarot/build.mjs [id ...]`. Names and lines come from `src/content/paths.json`; class pathways carry their own in `build.mjs`.

All 16 cards are done. `sheet.png` shows the whole set.

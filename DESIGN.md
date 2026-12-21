# Isekai Life design decisions

The approved display face is Cinzel 700 (sample B) for names, headings and major buttons. Use Source Sans 3 at 400 for body text. Both Latin WOFF2 files are self-hosted under public/fonts with their SIL Open Font License files in the respective family directories.

Keep the seven colours in src/ui/tokens.css synchronized with src/ui/kit/tincture.ts. Use argent on sable for prose, or on sable for years and sable on or for the primary action. Use a minimum 44 px touch target.

The approved shield is 32 × 36 logical pixels, displayed at 4× on the dashboard, 6× in Profile and 2× in lists. The 12 × 12 single-colour sword, magic and heart silhouettes use the existing strength, magic and health icons as references. See docs/design/shield-preview.html. The smaller dashboard shield prioritizes the chronicle. The user approved the original portraits and world map in art/previews/kin.png and art/previews/kingdoms.png.

Use the approved sword shield in art/previews/launcher.png for the launcher and splash. Preserve hard pixel edges and the #15121c splash background.

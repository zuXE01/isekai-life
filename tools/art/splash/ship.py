"""Copies the splash pictures into the game as lossless WebP: python tools/art/splash/ship.py (needs Pillow)."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[3]
out = root / 'public/art/cast'
out.mkdir(parents=True, exist_ok=True)
for png in sorted((root / 'art/previews/splash').glob('*/*.png')):
    if png.parent.name != 'sheets':
        Image.open(png).convert('RGB').save(out / f'{png.stem}.webp', lossless=True, quality=100, method=6)
print(len(list(out.glob('*.webp'))), 'pictures', sum(f.stat().st_size for f in out.glob('*.webp')) // 1024, 'KB')

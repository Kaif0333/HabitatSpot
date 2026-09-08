"""derive-assets.py - turn the approved masters in ../assets into web-ready WebP files under public/assets.

    python scripts/derive-assets.py            # writes only what is missing or older than its master
    python scripts/derive-assets.py --force    # rewrites everything

Rules (from docs/specifications.md and the asset cards):
  * photographs: WebP quality 82, sRGB, longest edge as listed, no metadata
  * cut-outs (icons, deed face): WebP with alpha, quality 90, square, trimmed to content + 6 % margin
  * nothing here is a master; every file can be regenerated from ../assets at any time
Needs only Python + Pillow.
"""
import os
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
APP = HERE.parent
ASSETS = APP.parent / "assets"
OUT = APP / "public" / "assets"
FORCE = "--force" in sys.argv

# (master relative to ../assets, output relative to public/assets, longest edge px, kind)
JOBS = [
    # heroes and chooser panels (posters and backdrops)
    ("stay/hero/stay-hero-16x9-start.png", "stay/hero/stay-hero-16x9-start.webp", 1920, "photo"),
    ("stay/hero/stay-hero-9x16-start.png", "stay/hero/stay-hero-9x16-start.webp", 1280, "photo"),
    ("buy/hero/buy-hero-16x9-start-clean.png", "buy/hero/buy-hero-16x9-start.webp", 1920, "photo"),
    ("buy/hero/buy-hero-9x16-start.png", "buy/hero/buy-hero-9x16-start.webp", 1280, "photo"),
    ("jobs/hero/jobs-hero-16x9-start-clean.png", "jobs/hero/jobs-hero-16x9-start.webp", 1920, "photo"),
    ("jobs/hero/jobs-hero-9x16-start.png", "jobs/hero/jobs-hero-9x16-start.webp", 1280, "photo"),
    ("shared/chooser/chooser-stay-9x16-start.png", "shared/chooser/chooser-stay-9x16-start.webp", 1280, "photo"),
    ("shared/chooser/chooser-buy-9x16-start.png", "shared/chooser/chooser-buy-9x16-start.webp", 1280, "photo"),
    ("shared/chooser/chooser-jobs-9x16-start.png", "shared/chooser/chooser-jobs-9x16-start.webp", 1280, "photo"),
    # hero story frames: FIRST = poster, MID = reduced-motion hero, LAST = end-state still (OG / email inputs)
    *[(f"{mode}/hero/{mode}-hero-{frame}-{ratio}.png", f"{mode}/hero/{mode}-hero-{frame}-{ratio}.webp",
       1920 if ratio == "16x9" else 1280, "photo")
      for mode in ("stay", "buy", "jobs") for frame in ("first", "mid", "last") for ratio in ("16x9", "9x16")
      if not (mode == "jobs" and frame == "last" and ratio == "9x16")],  # Jobs has one street video (16:9); phones use MID
    # lifestyle
    ("stay/lifestyle/stay-owner-handover-3x4-v2.png", "stay/lifestyle/stay-owner-handover-3x4.webp", 1024, "photo"),
    ("stay/lifestyle/stay-owner-handover-16x9-v2.png", "stay/lifestyle/stay-owner-handover-16x9.webp", 1280, "photo"),
    ("stay/lifestyle/stay-parents-visiting-4x5.png", "stay/lifestyle/stay-parents-visiting-4x5.webp", 1024, "photo"),
    ("stay/lifestyle/stay-parents-visiting-16x9.png", "stay/lifestyle/stay-parents-visiting-16x9.webp", 1280, "photo"),
    # deed face (alpha)
    ("buy/deed/buy-deed-face-texture-2048.png", "buy/deed/buy-deed-face-1024.webp", 1024, "cutout"),
    ("buy/deed/buy-deed-face-2x3-2048.png", "buy/deed/buy-deed-face-2x3-1536.webp", 1536, "photo"),
    # terraces still (poster for the terraces loop)
    ("buy/loop/buy-terraces-still-16x9.png", "buy/loop/buy-terraces-still-16x9.webp", 1920, "photo"),
]
# category tiles and listing placeholders: every file in the folder
FOLDERS = [
    ("stay/tiles", "stay/tiles", 1024, "photo"),
    ("buy/tiles", "buy/tiles", 1024, "photo"),
    ("jobs/tiles", "jobs/tiles", 1024, "photo"),
    ("stay/placeholders", "stay/placeholders", 1280, "photo"),
    ("buy/placeholders", "buy/placeholders", 1280, "photo"),
    ("jobs/placeholders", "jobs/placeholders", 1024, "photo"),
]
# clay icons: 512 and 256 with alpha
ICON_FOLDERS = ["buy/icons", "jobs/icons"]


def newer(master: Path, out: Path) -> bool:
    return FORCE or not out.exists() or out.stat().st_mtime < master.stat().st_mtime


def save_photo(master: Path, out: Path, edge: int) -> None:
    im = Image.open(master).convert("RGB")
    im.thumbnail((edge, edge), Image.LANCZOS)
    out.parent.mkdir(parents=True, exist_ok=True)
    im.save(out, "WEBP", quality=82, method=6)


def save_cutout(master: Path, out: Path, edge: int) -> None:
    im = Image.open(master).convert("RGBA")
    box = im.getbbox()
    if box:
        im = im.crop(box)
    side = int(max(im.size) * 1.12)
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    canvas.thumbnail((edge, edge), Image.LANCZOS)
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out, "WEBP", quality=90, method=6)


def main() -> int:
    if not ASSETS.exists():
        print(f"masters folder not found: {ASSETS}")
        return 1
    written = skipped = missing = 0
    work = []
    for rel, out_rel, edge, kind in JOBS:
        work.append((ASSETS / rel, OUT / out_rel, edge, kind))
    for src_dir, out_dir, edge, kind in FOLDERS:
        d = ASSETS / src_dir
        if d.exists():
            for p in sorted(d.glob("*.png")):
                work.append((p, OUT / out_dir / (p.stem + ".webp"), edge, kind))
    for src_dir in ICON_FOLDERS:
        d = ASSETS / src_dir
        if d.exists():
            for p in sorted(d.glob("*-2048.png")):
                stem = p.stem.replace("-2048", "")
                for edge in (512, 256):
                    work.append((p, OUT / "icons" / f"{stem}-{edge}.webp", edge, "cutout"))
    for master, out, edge, kind in work:
        if not master.exists():
            print(f"missing master: {master.relative_to(ASSETS)}")
            missing += 1
            continue
        if not newer(master, out):
            skipped += 1
            continue
        (save_cutout if kind == "cutout" else save_photo)(master, out, edge)
        print(f"wrote {out.relative_to(OUT)}  ({out.stat().st_size // 1024} KB)")
        written += 1
    print(f"done: {written} written, {skipped} up to date, {missing} missing masters")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())

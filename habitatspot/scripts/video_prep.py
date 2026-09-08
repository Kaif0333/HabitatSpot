#!/usr/bin/env python
"""
video_prep.py - turn a raw hero loop into web-ready files + poster + manifest.

    python scripts/video_prep.py <input.mp4 | folder> <out folder> [options]

What it does, in order:
  1. optionally crops N% from every side (--crop 4 removes a corner watermark)
  2. makes the clip loop seamlessly:
        default    cross-fade the last 12 frames into the first (xfade)
        --pingpong play forward, then backward (for clips that do not return
                   to their start pose)
        --no-loop  leave the clip as it is
  3. encodes  desktop (long edge 1280) and mobile (long edge 640)
        H.264  crf 24, faststart, no audio   -> desktop.mp4 / mobile.mp4
        AV1    crf 38, preset 6 (libsvtav1; libaom-av1 fallback)
                                             -> desktop.av1.mp4 / mobile.av1.mp4
        Every loop must ship both codecs, so the run stops before it starts if
        this ffmpeg has no AV1 encoder - unless you pass --no-av1 on purpose.
  4. writes poster.webp (desktop) and poster-mobile.webp from frame 0 (Pillow)
  5. writes manifest.json (sizes, bytes, duration, loop mode, posters, hash)
  6. with --pair FOLDER, records the 16:9 / 9:16 pairing in both manifests, so
     one LoopVideo can serve the wide hero on desktop and the tall one on phones
  7. prints a summary table; a file over the budget (1.5 MB) is re-encoded a
     little smaller until it fits ("squeezed"); exits 1 if it still does not fit

Needs only Python + imageio-ffmpeg + Pillow (no system ffmpeg).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path

try:
    import imageio_ffmpeg
    from PIL import Image
except ImportError as e:  # pragma: no cover
    sys.exit(f"Missing Python package: {e.name}. Run: pip install imageio-ffmpeg pillow")

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# Long edge in pixels for each size we ship. 16:9 -> 1280x720 / 640x360,
# 9:16 -> 720x1280 / 360x640. The short edge follows the source aspect.
SIZES = {"desktop": 1280, "mobile": 640}
XFADE_FRAMES = 12
DEFAULT_BUDGET_MB = 1.5
DEFAULT_CRF = 24        # H.264 quality (lower = better + bigger)
DEFAULT_AV1_CRF = 38    # AV1 quality
MAX_CRF, MAX_AV1_CRF = 32, 50  # how far the automatic squeeze may go
POSTER_QUALITY = 80   # the Blueprint's WebP q80 for every poster


# --------------------------------------------------------------------------- #
# helpers
# --------------------------------------------------------------------------- #
def run(args: list[str], quiet: bool = True) -> subprocess.CompletedProcess:
    """Run ffmpeg and raise with its own error text if it fails."""
    cmd = [FFMPEG, "-hide_banner", "-y", "-nostdin", *args]
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        tail = "\n".join(proc.stderr.strip().splitlines()[-12:])
        raise RuntimeError(f"ffmpeg failed ({' '.join(args[:6])} ...):\n{tail}")
    if not quiet:
        print(proc.stderr)
    return proc


@dataclass
class Probe:
    width: int
    height: int
    fps: float
    duration: float
    frames: int


def probe(path: Path) -> Probe:
    """Read size / fps / duration from `ffmpeg -i` (imageio ships no ffprobe)."""
    proc = subprocess.run(
        [FFMPEG, "-hide_banner", "-i", str(path)],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    err = proc.stderr
    m_dur = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", err)
    m_vid = re.search(r"Video:.*?,\s*(\d{2,5})x(\d{2,5})", err)
    m_fps = re.search(r"(\d+(?:\.\d+)?)\s*fps", err)
    if not (m_dur and m_vid):
        raise RuntimeError(f"Could not read video info from {path.name}:\n{err[-600:]}")
    h, m, s = m_dur.groups()
    duration = int(h) * 3600 + int(m) * 60 + float(s)
    fps = float(m_fps.group(1)) if m_fps else 24.0
    return Probe(int(m_vid.group(1)), int(m_vid.group(2)), fps, duration, round(duration * fps))


def encoders() -> set[str]:
    proc = subprocess.run([FFMPEG, "-hide_banner", "-encoders"], capture_output=True, text=True,
                          encoding="utf-8", errors="replace")
    return {line.split()[1] for line in proc.stdout.splitlines() if re.match(r"\s*V", line) and len(line.split()) > 1}


def pick_av1_encoder(enc: set[str]) -> tuple[str | None, str]:
    """Choose the AV1 encoder this ffmpeg has. Returns (encoder or None, note)."""
    if "libsvtav1" in enc:
        return "libsvtav1", ""
    if "libaom-av1" in enc:
        return "libaom-av1", "libsvtav1 is not in this ffmpeg build; using libaom-av1 instead (same quality, slower)."
    return None, ("No AV1 encoder in this ffmpeg build (libsvtav1 / libaom-av1). Every loop must ship "
                  "H.264 AND AV1, so this run would leave a half-complete set that the 1.5 MB rule cannot "
                  "check. Install an ffmpeg with AV1, or pass --no-av1 if you accept H.264 only.")


def web_path(folder: Path) -> str:
    """Turn public/media/stay/curtain-loop into the /media/stay/curtain-loop the site uses."""
    parts = folder.resolve().parts
    if "public" in parts:
        i = len(parts) - 1 - parts[::-1].index("public")
        return "/" + "/".join(parts[i + 1:])
    return "/" + folder.as_posix().lstrip("/")


def write_pair(a_dir: Path, b_dir: Path) -> str:
    """Record the 16:9 / 9:16 pairing in BOTH manifests. The wider loop is the desktop one."""
    pairs = []
    for folder in (a_dir, b_dir):
        mf = folder / "manifest.json"
        if not mf.exists():
            raise RuntimeError(f"--pair needs a finished folder; {mf} does not exist yet.")
        pairs.append((folder, json.loads(mf.read_text(encoding="utf-8"))))
    (a_folder, a_manifest), (b_folder, b_manifest) = pairs

    def widest(m: dict) -> float:
        d = m.get("sizes", {}).get("desktop", {})
        return (d.get("width", 0) or 0) / max(1, d.get("height", 0) or 1)

    if widest(a_manifest) < widest(b_manifest):
        (a_folder, a_manifest), (b_folder, b_manifest) = (b_folder, b_manifest), (a_folder, a_manifest)
    desktop, mobile = web_path(a_folder), web_path(b_folder)
    for folder, manifest, role in ((a_folder, a_manifest, "desktop"), (b_folder, b_manifest, "mobile")):
        manifest["pair"] = {"role": role, "desktop": desktop, "mobile": mobile}
        (folder / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return f"{desktop} (16:9) + {mobile} (9:16)"


def even(n: float) -> int:
    """Video encoders want even dimensions."""
    return max(2, int(round(n / 2)) * 2)


def target_size(w: int, h: int, long_edge: int) -> tuple[int, int]:
    if w >= h:
        return long_edge, even(h * long_edge / w)
    return even(w * long_edge / h), long_edge


def sha256_short(path: Path) -> str:
    d = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            d.update(chunk)
    return d.hexdigest()[:16]


def fmt_kb(n: int) -> str:
    return f"{n / 1024:,.0f} KB"


# --------------------------------------------------------------------------- #
# the pipeline for one clip
# --------------------------------------------------------------------------- #
def build_loop_filter(src: Probe, crop_pct: float, loop: str) -> tuple[str, float]:
    """Return (filter_complex string ending in [out], expected duration)."""
    chain: list[str] = []
    if crop_pct > 0:
        c = crop_pct / 100.0
        cw, ch = even(src.width * (1 - 2 * c)), even(src.height * (1 - 2 * c))
        chain.append(f"crop={cw}:{ch}:(iw-{cw})/2:(ih-{ch})/2")
    fps = src.fps
    chain.append(f"fps={fps:g}")  # xfade / concat need a constant frame rate
    pre = ",".join(chain)

    if loop == "xfade":
        d = XFADE_FRAMES / fps  # seconds of overlap
        if src.duration <= 3 * d:
            raise RuntimeError("Clip is too short to cross-fade its ends; use --no-loop.")
        body_len = src.duration - d
        # [main] = clip from t=d to the end. [head] = the first d seconds.
        # The last d seconds of [main] cross-fade into [head], so the final frame
        # matches frame d, which is exactly where [main] starts. Seamless.
        fc = (
            f"[0:v]{pre},split[a][b];"
            f"[a]trim=start={d:.6f},setpts=PTS-STARTPTS,fps={fps:g}[main];"
            f"[b]trim=duration={d:.6f},setpts=PTS-STARTPTS,fps={fps:g}[head];"
            f"[main][head]xfade=transition=fade:duration={d:.6f}:offset={body_len - d:.6f}[out]"
        )
        return fc, body_len
    if loop == "pingpong":
        # Forward, then backward. The reversed copy drops its first and last frame so
        # neither the turning point nor the loop point shows the same frame twice.
        n = src.frames
        fc = (
            f"[0:v]{pre},split[a][b];"
            f"[b]reverse,trim=start_frame=1:end_frame={max(2, n - 1)},setpts=PTS-STARTPTS[r];"
            f"[a][r]concat=n=2:v=1:a=0[out]"
        )
        return fc, (2 * n - 2) / fps
    fc = f"[0:v]{pre}[out]"
    return fc, src.duration


def prep_one(src_path: Path, out_dir: Path, *, name: str, crop: float, loop: str,
             budget_mb: float, av1_encoder: str | None, crf: int, av1_crf: int,
             fit: bool) -> tuple[dict, bool]:
    t0 = time.time()
    budget = int(budget_mb * 1024 * 1024)
    out_dir.mkdir(parents=True, exist_ok=True)
    src = probe(src_path)
    print(f"\n{src_path.name}: {src.width}x{src.height} @ {src.fps:g} fps, {src.duration:.2f}s")
    print(f"  -> {out_dir}  (crop {crop:g}%, loop: {loop})")

    fc, _expected = build_loop_filter(src, crop, loop)

    with tempfile.TemporaryDirectory(prefix="hs-video-") as tmp:
        tmp = Path(tmp)
        # 1) Render the cropped + looped clip ONCE, near-lossless, at source size.
        master = tmp / "master.mp4"
        run(["-i", str(src_path), "-filter_complex", fc, "-map", "[out]", "-an",
             "-c:v", "libx264", "-preset", "veryfast", "-qp", "0", "-pix_fmt", "yuv420p", str(master)])
        loop_probe = probe(master)
        print(f"  loop rendered: {loop_probe.width}x{loop_probe.height}, {loop_probe.duration:.2f}s "
              f"({loop_probe.frames} frames) in {time.time() - t0:.0f}s")

        # 2) Poster from frame 0 (Pillow), both sizes.
        frame0 = tmp / "frame0.png"
        run(["-i", str(master), "-frames:v", "1", str(frame0)])
        posters: dict[str, str] = {}
        with Image.open(frame0) as im:
            im = im.convert("RGB")
            for key, long_edge in SIZES.items():
                w, h = target_size(loop_probe.width, loop_probe.height, long_edge)
                fname = "poster.webp" if key == "desktop" else "poster-mobile.webp"
                im.resize((w, h), Image.LANCZOS).save(out_dir / fname, "WEBP", quality=POSTER_QUALITY, method=6)
                posters[key] = fname

        # 3) Encodes.
        files: dict[str, dict] = {}
        sizes: dict[str, dict] = {}
        for key, long_edge in SIZES.items():
            w, h = target_size(loop_probe.width, loop_probe.height, long_edge)
            sizes[key] = {"width": w, "height": h}
            scale = f"scale={w}:{h}:flags=lanczos"

            h264 = out_dir / f"{key}.mp4"
            crf_used = crf
            while True:
                run(["-i", str(master), "-vf", scale, "-an",
                     "-c:v", "libx264", "-preset", "slow", "-crf", str(crf_used), "-profile:v", "high",
                     "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(h264)])
                if h264.stat().st_size <= budget or not fit or crf_used >= MAX_CRF:
                    break
                crf_used += 2  # squeeze: a little more compression, try again
            files[h264.name] = {"codec": "h264", "size": key, "bytes": h264.stat().st_size,
                                "type": "video/mp4", "crf": crf_used}
            squeezed = f"  (squeezed to crf {crf_used} to fit the budget)" if crf_used != crf else ""
            print(f"  {h264.name:16} {fmt_kb(files[h264.name]['bytes']):>10}   ({time.time() - t0:.0f}s){squeezed}")

            if av1_encoder:
                av1_file = out_dir / f"{key}.av1.mp4"
                if av1_encoder == "libsvtav1":
                    codec = ["-c:v", "libsvtav1", "-preset", "6"]
                else:
                    codec = ["-c:v", "libaom-av1", "-b:v", "0", "-cpu-used", "6", "-row-mt", "1", "-tiles", "2x1"]
                av1_crf_used = av1_crf
                while True:
                    run(["-i", str(master), "-vf", scale, "-an", *codec, "-crf", str(av1_crf_used), "-g", "240",
                         "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(av1_file)])
                    if av1_file.stat().st_size <= budget or not fit or av1_crf_used >= MAX_AV1_CRF:
                        break
                    av1_crf_used += 3
                files[av1_file.name] = {"codec": "av1", "size": key, "bytes": av1_file.stat().st_size,
                                        "type": 'video/mp4; codecs="av01.0.05M.08"', "crf": av1_crf_used}
                squeezed = f"  (squeezed to crf {av1_crf_used})" if av1_crf_used != av1_crf else ""
                print(f"  {av1_file.name:16} {fmt_kb(files[av1_file.name]['bytes']):>10}   ({time.time() - t0:.0f}s){squeezed}")

    for key in posters:
        p = out_dir / posters[key]
        files[p.name] = {"codec": "webp", "size": key, "bytes": p.stat().st_size, "type": "image/webp"}

    over = [n for n, f in files.items() if f["codec"] != "webp" and f["bytes"] > budget]

    manifest = {
        "name": name,
        "source": src_path.name,
        "sourceHash": sha256_short(src_path),
        "durationSec": round(loop_probe.duration, 3),
        "fps": loop_probe.fps,
        "loop": loop,
        "cropPct": crop,
        "aspect": f"{loop_probe.width}:{loop_probe.height}",
        "sizes": sizes,
        "files": files,
        "posters": posters,
        "av1": av1_encoder or None,
        "budgetBytes": budget,
        "overBudget": over,
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return manifest, not over


def print_table(results: list[tuple[Path, dict, bool]], budget_mb: float) -> None:
    print("\n" + "=" * 78)
    print(f"{'folder':34} {'file':18} {'size':>10} {'ok':>4}")
    print("-" * 78)
    for out_dir, m, _ in results:
        first = True
        for fname, f in m["files"].items():
            flag = "" if f["codec"] == "webp" else ("OVER" if fname in m["overBudget"] else "ok")
            label = str(out_dir).replace("\\", "/")
            label = ("..." + label[-31:] if len(label) > 34 else label) if first else ""
            print(f"{label:34} {fname:18} {fmt_kb(f['bytes']):>10} {flag:>4}")
            first = False
        print(f"{'':34} {'loop: ' + m['loop']:18} {m['durationSec']:>8.2f}s")
        print("-" * 78)
    bad = [m["name"] for _, m, ok in results if not ok]
    if bad:
        print(f"FAILED: over the {budget_mb} MB budget -> {', '.join(bad)}. Shorten the clip, or raise --budget.")
    else:
        print(f"All encodes are under the {budget_mb} MB budget.")


# --------------------------------------------------------------------------- #
def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input", help="an .mp4 file, or a folder of .mp4 files")
    ap.add_argument("out", help="output folder, e.g. public/media/stay/curtain-loop "
                                "(for a folder input, one sub-folder per clip is created inside)")
    ap.add_argument("--crop", type=float, default=0, metavar="PCT",
                    help="crop this percent from every side, e.g. 4 (removes a corner watermark)")
    loop = ap.add_mutually_exclusive_group()
    loop.add_argument("--no-loop", action="store_true", help="keep the clip as is (no loop treatment)")
    loop.add_argument("--pingpong", action="store_true", help="forward then backward instead of cross-fade")
    ap.add_argument("--no-av1", action="store_true", help="skip the AV1 encodes")
    ap.add_argument("--budget", type=float, default=DEFAULT_BUDGET_MB, metavar="MB",
                    help=f"max size per video file (default {DEFAULT_BUDGET_MB})")
    ap.add_argument("--crf", type=int, default=DEFAULT_CRF, help=f"H.264 quality, default {DEFAULT_CRF} (higher = smaller file)")
    ap.add_argument("--av1-crf", type=int, default=DEFAULT_AV1_CRF, help=f"AV1 quality, default {DEFAULT_AV1_CRF}")
    ap.add_argument("--no-fit", action="store_true",
                    help="do not squeeze automatically when a file is over budget (then the run fails instead)")
    ap.add_argument("--name", help="name written into manifest.json (default: output folder name)")
    ap.add_argument("--pair", metavar="FOLDER",
                    help="the finished folder holding the other aspect of this hero (16:9 <-> 9:16); "
                         "the pairing is written into both manifests so LoopVideo can serve one on "
                         "desktop and the other on phones")
    args = ap.parse_args(argv)

    src = Path(args.input)
    out = Path(args.out)
    if not src.exists():
        print(f"Input not found: {src}", file=sys.stderr)
        return 2
    if src.is_dir():
        clips = sorted(p for p in src.iterdir() if p.suffix.lower() in {".mp4", ".mov", ".webm", ".mkv"})
        if not clips:
            print(f"No video files in {src}", file=sys.stderr)
            return 2
        jobs = [(p, out / p.stem, p.stem) for p in clips]
    else:
        jobs = [(src, out, args.name or out.name)]

    loop_mode = "none" if args.no_loop else ("pingpong" if args.pingpong else "xfade")
    print(f"ffmpeg: {FFMPEG}")

    # Decide the AV1 encoder before any work starts. A missing encoder is a hard stop:
    # a set without AV1 is half-complete and the 1.5 MB rule cannot be checked on it.
    av1_encoder: str | None = None
    if args.no_av1:
        print("note: AV1 skipped (--no-av1).")
    else:
        av1_encoder, note = pick_av1_encoder(encoders())
        if av1_encoder is None:
            print(f"ERROR: {note}", file=sys.stderr)
            return 1
        if note:
            print(f"note: {note}")

    if args.pair and len(jobs) != 1:
        print("--pair works on one clip at a time, not on a folder of clips.", file=sys.stderr)
        return 2

    results: list[tuple[Path, dict, bool]] = []
    ok_all = True
    for src_path, out_dir, name in jobs:
        try:
            m, ok = prep_one(src_path, out_dir, name=name, crop=args.crop, loop=loop_mode,
                             budget_mb=args.budget, av1_encoder=av1_encoder,
                             crf=args.crf, av1_crf=args.av1_crf, fit=not args.no_fit)
        except RuntimeError as e:
            print(f"\nERROR while preparing {src_path.name}:\n{e}", file=sys.stderr)
            return 1
        results.append((out_dir, m, ok))
        ok_all = ok_all and ok

    if args.pair:
        try:
            print(f"\npaired: {write_pair(results[0][0], Path(args.pair))}")
        except (RuntimeError, OSError, ValueError) as e:
            print(f"\nERROR while pairing: {e}", file=sys.stderr)
            return 1

    print_table(results, args.budget)
    return 0 if ok_all else 1


if __name__ == "__main__":
    sys.exit(main())

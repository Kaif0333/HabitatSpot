# Preparing a hero video loop (video_prep.py)

This is the one tool we use to turn a raw video clip (from a generation service, a phone, a
stock site, anywhere) into the small, clean, looping files the website needs.
Run it once per clip. It never touches the original file.

## What you get

For an input like `stay-curtain-loop-16x9-720p.mp4` it creates a folder such as
`public/media/stay/curtain-loop/` containing:

| File | What it is | Who gets it |
|---|---|---|
| `desktop.mp4` | H.264 video, long edge 1280 px | laptops and tablets, every browser |
| `desktop.av1.mp4` | AV1 video, same size, about a third of the bytes | modern browsers (Chrome, Edge, Firefox, new Safari) |
| `mobile.mp4` | H.264 video, long edge 640 px | phones |
| `mobile.av1.mp4` | AV1 video, long edge 640 px | modern phones |
| `poster.webp` | the very first frame as a picture, 1280 wide | shown instantly while the video loads, or forever if the browser refuses to autoplay |
| `poster-mobile.webp` | the same picture, 640 wide | phones |
| `manifest.json` | a small text file listing every file above with its size in bytes, the duration, the loop type and a fingerprint of the source clip | the website code reads this, and you can open it to check numbers |

Sound is always removed (hero loops are silent). No file may be larger than
**1.5 MB**. If one comes out bigger, the tool compresses it a little harder and
tries again ("squeezed"); if it still does not fit, the run stops with an error
so nothing oversized ever reaches the site.

## How to run it

Open a terminal in the `habitatspot` folder and type:

```
python scripts/video_prep.py <the clip> <the output folder> [options]
```

Real examples (the two loops already on the site):

```
python scripts/video_prep.py "../assets/stay/loop/stay-curtain-loop-16x9-720p.mp4" public/media/stay/curtain-loop --crop 4
python scripts/video_prep.py "../assets/stay/loop/stay-curtain-loop-9x16-720p.mp4" public/media/stay/curtain-loop-9x16 --pingpong
```

You can also point it at a whole folder of clips; it makes one sub-folder per clip.

Expect 1 to 3 minutes per clip. AV1 is slow to make but fast to download, which
is the right trade: we encode once, visitors download millions of times.

## Options

| Option | Plain English |
|---|---|
| `--crop 4` | Cut 4 % off every edge. Use this when a generator put a small watermark in a corner. The picture is then scaled back up, so keep the number small (2 to 5). |
| *(nothing)* | Default loop treatment: the last half second melts into the first half second so the loop point is invisible. Best for gentle, continuous motion (curtains, water, light). |
| `--pingpong` | Play forward, then backward. Use it when the clip ends in a different place than it started (someone walks in, a door opens). The loop becomes twice as long. |
| `--no-loop` | Leave the clip exactly as it is. |
| `--no-av1` | Skip the AV1 files (faster; the H.264 files still work everywhere). |
| `--budget 2` | Change the size limit, in MB. Only do this if the founder agrees; 1.5 MB is the rule. |
| `--crf 26` | Ask for a smaller H.264 file up front (higher number = smaller and slightly softer). |
| `--name x` | The name written into `manifest.json`; defaults to the output folder name. |

## Folder naming rule

`public/media/<mode>/<name>/` where `<mode>` is `stay`, `buy`, `jobs` or `shared`
and `<name>` says what the clip shows, in kebab-case: `curtain-loop`,
`curtain-loop-9x16`, `plot-drone-loop`, `office-morning-loop`.

The website then only needs the folder path. `LoopVideo` (the React piece in
`src/components/media/LoopVideo.tsx`) takes `base="/media/stay/curtain-loop"`
and picks the right file for the visitor's device and browser by itself, shows
the poster first, plays only when the loop is on screen, and never plays for
people who asked their device for reduced motion.

## Checking a result

1. Open the output folder and look at `poster.webp`. That is the exact first
   frame of the loop. If a watermark is still visible, rerun with a bigger `--crop`.
2. Read the table the tool prints. Every video line must say `ok`.
3. Open `/gallery` on the dev site and find "Hero loop: poster, sizes and
   manifest". Play the loop and watch the loop point.

## Things that can go wrong

- **"Missing Python package"**: run `pip install imageio-ffmpeg pillow` once.
- **"Clip is too short to cross-fade"**: the clip is under about 2 seconds; use `--no-loop` or a longer clip.
- **"FAILED: over the 1.5 MB budget"**: the clip is too long or too busy. Use a shorter clip (6 to 10 seconds is ideal) or the default cross-fade instead of `--pingpong`.
- **AV1 note about libsvtav1**: our bundled ffmpeg does not have the fast AV1 encoder, so the tool uses the slower one automatically. Same quality, same files, just more waiting. If no AV1 encoder exists at all, the tool says so and skips those two files; the site still works with H.264.

# HabitatSpot assets — inventory and review (28 Aug 2026)

Folder rule: `assets/{mode}/{section}/{mode}-{section}-{asset}-{variant}.{ext}`
Originals are kept as delivered (renamed only). Derived files (WebP icons) sit in `webp/`. Candidates live in `_review/` and retired picks in `_superseded/`; neither is committed — see `assets/README.md`.

## shared/icons  — APPROVED (9/9)
| file | status | note |
|---|---|---|
| shared-icon-house-1254.png | approved | master clay reference (Image 1 for all other clay icons) |
| shared-icon-pin-1254.png | approved | |
| shared-icon-key-1254.png | approved | |
| shared-icon-briefcase-1254.png | approved | |
| shared-icon-star-1254.png | approved | whole object is accent — fine, it is one element |
| shared-icon-shield-1254.png | approved | coral tick = universal shield |
| shared-icon-bell-1254.png | approved | |
| shared-icon-chat-bubble-1254.png | approved | |
| shared/safety/shared-safety-shield-1254.png | approved | charcoal tick + dotted visit-first path; mode tints applied in code |
`webp/` = trimmed, re-squared, 512 and 256 px versions for the site. Shadows are added in CSS.

## stay/hero — stills APPROVED, alternates kept
| file | status | note |
|---|---|---|
| stay-hero-first-16x9.png (1672×941) | approved | poster + first frame of the clip |
| stay-hero-first-9x16.png (941×1672) | approved | mobile poster |
| stay-hero-mid-16x9.png (1376×768) | approved (soft) | reduced-motion still; 1K only — regenerate at 2K with a reference-guided edit (optional) |
| stay-hero-mid-9x16.png | approved (soft) | same note |
| stay-hero-last-16x9.png | approved | strong orange grade; alternate is softer |
| stay-hero-last-9x16.png | approved | |
| alternates/*-alt-neutral-light / *-alt-soft-gold | kept | not used by the clips; may be used as OG/social stills |

## stay/hero/clips — APPROVED (4/4)
| file | status | note |
|---|---|---|
| stay-hero-clip-a-16x9-720p.mp4 | approved | bed + desk fade in place, curtains open; motion sits in the first ~4.5 s — frames will be extracted from that section only |
| stay-hero-clip-b-16x9-720p.mp4 | approved | lamp + plant appear, light warms evenly, slight push-in; joins clip A seamlessly (diff 3.7) |
| stay-hero-clip-b-9x16-720p.mp4 | approved (minor) | plant sits at the right edge; join with clip A is mildly visible (diff 7.4) — will be blended over 3 frames in code |
| stay-hero-clip-a-9x16-720p.mp4 | approved (redone 28 Aug) | bed and desk fade in place, fully inside the frame; first frame matches the 9:16 poster (diff 2); joins clip B seamlessly (diff 5) |
All clips: 720p, 24 fps, 8 s, a generator watermark bottom-right → removed by a 4 % crop on all sides during frame extraction (invisible under object-fit: cover). Optional: re-render the 16:9 finals on Quality tier at 1080p.

## stay/loop — 1 of 2 seamless
| file | status | note |
|---|---|---|
| stay-curtain-loop-16x9-720p.mp4 | approved | seam diff ≈ 5 — tail-to-head cross-fade in ffmpeg makes it invisible |
| stay-curtain-loop-9x16-720p.mp4 | approved via ping-pong | seam diff 12–27 (curtain ends in a different position) — will be played forward-then-reverse, which is seamless by construction; no regeneration needed |
| stay-curtain-still-16x9.png / -9x16.png | approved | posters |

## stay/tiles — APPROVED (6/6)
single-room · pg-shared · flat · house · villa · remote-stay — all 1122×1402 (4:5), warm grade consistent, no text/logos found on shelves, frames, bottles or walls. Light direction varies a little between tiles (window left vs right) — acceptable.

## Still to generate (Stay), in order — prompts are on the Blueprint cards
1. stay-icon-set — 7 clay icons (bed, plant, backpack, meal, wifi, sun, calendar), one per generation, house as Image 1
2. stay-listing-placeholder-photos — 5 demo listing photos
3. stay-owner-handover-still — keys in open palm (generate 6, pick 1)
4. stay-parents-visiting (nice-to-have)
5. stay-bed-lamp-turntable (nice-to-have, last)
Then the Buy set (hero first frames first), then the Jobs set.

## stay/icons — APPROVED (7/7)
Delivered as crops from one sheet (fragments of neighbouring icons at the edges). Cleaned by removing every piece that touched the image border; complete objects kept (sun 8 rays, wifi 3 pieces, pot + spoon). Re-squared with 6 % padding. `originals/` keeps the as-delivered crops.
| file | status | note |
|---|---|---|
| stay-icon-bed-1150.png | approved (redone 28 Aug) | full 1254 px regeneration, complete bed, transparent |
| stay-icon-plant-455.png | approved | sage leaves, terracotta pot |
| stay-icon-backpack-402.png | approved | |
| stay-icon-meal-377.png | approved | pot + spoon |
| stay-icon-wifi-388.png | approved | whole symbol is accent — fine (one symbol) |
| stay-icon-sun-403.png | approved | |
| stay-icon-calendar-351.png | approved | raised blank bars, no digits |
Resolution: 350–455 px sources (sheet crops). Fine for chips and feature rows (≤ 200 px on screen). If any of these is later used large (hero floating objects), regenerate that one alone at 2048 px with the house icon as Image 1. `webp/` = 512 (upscaled, slightly soft) and 256.

## stay/extras
| file | status | note |
|---|---|---|
| stay-house-illustration-1254.png | kept, off-style | a detailed two-storey clay house with lit windows and plants. Too detailed to sit in the icon family, but a good hero object for the owner section ("List free in 2 minutes"), the Stay panel of the root chooser, or the Stay "no photo yet" card. Original still in Downloads (was open in another program). |

## Batch 3 (28 Aug evening)
### stay/placeholders — APPROVED (5 subjects × 2 ratios)
single-room · pg-shared · flat · house-bedroom · remote-stay, each as 4:5 (1122×1402) and 16:9 (1672×941, "through the doorway" framing). Honest daylight look, warm grade, no text on shelves, wardrobes or wall art. Use 4:5 on cards, 16:9 in demo listing galleries.
### stay/lifestyle
| file | status | note |
|---|---|---|
| stay-owner-handover-hands-4x5.png (645×807) | approved — use this one | keys into an open palm, no faces (cropped by me from the 4:5 below) |
| stay-owner-handover-4x5.png / -16x9.png | kept as alternates | both show full, identifiable faces — against the bible rule (faces turned or soft); only use if you decide faces are OK |
| stay-parents-visiting-4x5.png / -16x9.png | approved | elderly couple from behind, one rolling suitcase, warm room — exactly the brief |
### stay/turntable
| file | status | note |
|---|---|---|
| stay-bed-lamp-master-1x1.png (1254², opaque cream) | approved | rest pose; complete object (bed, nightstand, lamp) |
| stay-bed-lamp-segment-01-720p.mp4 | approved as a 45° segment | camera locked, background constant, ~45° rotation in 8 s. A full 360° needs 7 more segments chained from the extracted last frame — OR use this single swing as a cursor "sway" (cursor X → ±22°), which needs nothing more. Recommended: sway. |

## Pending
Nothing for Stay or Shared. Next: Buy & Sell set, then Jobs set.

## Direction change (29 Aug) — superseded on 5 Sep 2026; the original plan is the plan
- No more frame-scrub sequences. Heroes become realistic 8 s video loops; scroll motion is code.
- All four directors independently judged the Stay hero clips A/B (room assembling) as the "AI look" → **retire them** (keep files; not used). Curtain loops stay as a small accent; bed + lamp turntable retired.
- Kept and still used: clay icon sets, Stay tiles, placeholder photos, handover-hands still, parents-visiting stills.

## Update (5 Sep 2026)

New approved masters, filed and committed:

| File | Ratio | Note |
|---|---|---|
| `stay/hero/stay-hero-16x9-start.png` | 16:9 | Empty designer apartment; the start still for the Stay hero loop and the reduced-motion image. Approved. |
| `buy/hero/buy-hero-16x9-start.png` | 16:9 | Buy hero start still. Approved. |
| `jobs/hero/jobs-hero-16x9-start.png` | 16:9 | Developer at a desk in a premium office, back to camera. Approved. |
| `shared/chooser/chooser-stay-9x16-start.png` | 9:16 | Chooser panel, Stay. Approved. |
| `shared/chooser/chooser-buy-9x16-start.png` | 9:16 | Chooser panel, Buy. Approved. |
| `shared/chooser/chooser-jobs-9x16-start.png` | 9:16 | Chooser panel, Jobs. Approved. |

Not committed: `stay/broll/stay-resident-working-16x9-candidate.png` — a candidate, not an approved master. It has an outstanding defect (chart-like lettering on the laptop screen) and no confirmed slot. Any file whose name still ends in `-candidate` is excluded from the repository by rule.

## Master inventory (regenerated 5 Sep 2026, after the final-plan batches)

Every master under `shared/`, `stay/`, `buy/`, `jobs/` (working folders `_review/`, `_superseded/`, `_wip/`, `originals/`, `alternates/`, `clips/` excluded). Web-ready derivatives are produced by `habitatspot/scripts/derive-assets.py` and `scripts/video_prep.py`.

| file | pixels | KB |
|---|---|---|
| shared/chooser/chooser-buy-9x16-start.png | 1152x2048 | 4072 |
| shared/chooser/chooser-jobs-9x16-start.png | 1152x2048 | 3529 |
| shared/chooser/chooser-stay-9x16-start.png | 1152x2048 | 3610 |
| shared/icons/shared-icon-bell-1254.png | 1254x1254 | 525 |
| shared/icons/shared-icon-briefcase-1254.png | 1254x1254 | 699 |
| shared/icons/shared-icon-chat-bubble-1254.png | 1254x1254 | 543 |
| shared/icons/shared-icon-house-1254.png | 1254x1254 | 805 |
| shared/icons/shared-icon-key-1254.png | 1254x1254 | 490 |
| shared/icons/shared-icon-pin-1254.png | 1254x1254 | 478 |
| shared/icons/shared-icon-shield-1254.png | 1254x1254 | 645 |
| shared/icons/shared-icon-star-1254.png | 1254x1254 | 603 |
| shared/safety/shared-safety-shield-1254.png | 1254x1254 | 502 |
| stay/broll/stay-resident-working-16x9-candidate.png | 2048x1152 | 1910 |
| stay/extras/stay-house-illustration-1254.png | 1254x1254 | 1639 |
| stay/hero/stay-hero-16x9-start.png | 2048x1152 | 2198 |
| stay/hero/stay-hero-9x16-start.png | 1536x2752 | 5724 |
| stay/hero/stay-hero-first-16x9.png | 1672x941 | 1649 |
| stay/hero/stay-hero-first-9x16.png | 941x1672 | 1769 |
| stay/hero/stay-hero-last-16x9.png | 1376x768 | 1901 |
| stay/hero/stay-hero-last-9x16.png | 768x1376 | 1949 |
| stay/hero/stay-hero-loop-16x9-1080p.mp4 | video | 4013 |
| stay/hero/stay-hero-loop-9x16-1080p.mp4 | video | 3191 |
| stay/hero/stay-hero-mid-16x9.png | 1376x768 | 1594 |
| stay/hero/stay-hero-mid-9x16.png | 768x1376 | 1642 |
| stay/icons/stay-icon-backpack-402.png | 402x402 | 147 |
| stay/icons/stay-icon-bed-1150.png | 1150x1150 | 1042 |
| stay/icons/stay-icon-calendar-351.png | 351x351 | 108 |
| stay/icons/stay-icon-meal-377.png | 377x377 | 87 |
| stay/icons/stay-icon-plant-455.png | 455x455 | 132 |
| stay/icons/stay-icon-sun-403.png | 403x403 | 90 |
| stay/icons/stay-icon-wifi-388.png | 388x388 | 82 |
| stay/lifestyle/stay-owner-handover-16x9-v2.png | 1536x864 | 2248 |
| stay/lifestyle/stay-owner-handover-16x9.png | 1376x768 | 1773 |
| stay/lifestyle/stay-owner-handover-3x4-v2.png | 1536x2048 | 5255 |
| stay/lifestyle/stay-owner-handover-4x5.png | 928x1152 | 1766 |
| stay/lifestyle/stay-owner-handover-hands-4x5.png | 645x807 | 585 |
| stay/lifestyle/stay-parents-visiting-16x9.png | 1672x941 | 1776 |
| stay/lifestyle/stay-parents-visiting-4x5.png | 1122x1402 | 1996 |
| stay/loop/stay-curtain-loop-16x9-720p.mp4 | video | 2228 |
| stay/loop/stay-curtain-loop-9x16-720p.mp4 | video | 2654 |
| stay/loop/stay-curtain-still-16x9.png | 1672x941 | 1856 |
| stay/loop/stay-curtain-still-9x16.png | 941x1672 | 2119 |
| stay/placeholders/stay-placeholder-flat-16x9.png | 1672x941 | 2019 |
| stay/placeholders/stay-placeholder-flat-4x5.png | 1122x1402 | 2341 |
| stay/placeholders/stay-placeholder-house-bedroom-16x9.png | 1672x941 | 1816 |
| stay/placeholders/stay-placeholder-house-bedroom-4x5.png | 1122x1402 | 2177 |
| stay/placeholders/stay-placeholder-pg-shared-16x9.png | 1672x941 | 2017 |
| stay/placeholders/stay-placeholder-pg-shared-4x5.png | 1122x1402 | 2302 |
| stay/placeholders/stay-placeholder-remote-stay-16x9.png | 1672x941 | 2060 |
| stay/placeholders/stay-placeholder-remote-stay-4x5.png | 1122x1402 | 2496 |
| stay/placeholders/stay-placeholder-single-room-16x9.png | 1672x941 | 1781 |
| stay/placeholders/stay-placeholder-single-room-4x5.png | 1122x1402 | 1907 |
| stay/tiles/stay-tile-flat-4x5.png | 1122x1402 | 2144 |
| stay/tiles/stay-tile-house-4x5.png | 1122x1402 | 2427 |
| stay/tiles/stay-tile-pg-shared-4x5.png | 1122x1402 | 2071 |
| stay/tiles/stay-tile-remote-stay-4x5.png | 1122x1402 | 2165 |
| stay/tiles/stay-tile-single-room-4x5.png | 1122x1402 | 2105 |
| stay/tiles/stay-tile-villa-4x5.png | 1122x1402 | 2352 |
| stay/turntable/stay-bed-lamp-master-1x1.png | 1254x1254 | 1617 |
| stay/turntable/stay-bed-lamp-segment-01-720p.mp4 | video | 835 |
| buy/deed/buy-deed-face-texture-2048.png | 2048x2048 | 2980 |
| buy/hero/buy-hero-16x9-start-clean.png | 2752x1536 | 5309 |
| buy/hero/buy-hero-16x9-start.png | 2048x1152 | 2152 |
| buy/hero/buy-hero-9x16-start.png | 1536x2752 | 5928 |
| buy/hero/buy-hero-loop-16x9-1080p.mp4 | video | 6075 |
| buy/hero/buy-hero-loop-9x16-1080p.mp4 | video | 6900 |
| buy/icons/buy-icon-compass-2048.png | 2048x2048 | 2474 |
| buy/icons/buy-icon-deed-scroll-2048.png | 2048x2048 | 2213 |
| buy/icons/buy-icon-plot-slab-2048.png | 2048x2048 | 2565 |
| buy/icons/buy-icon-road-2048.png | 2048x2048 | 2336 |
| buy/icons/buy-icon-ruler-2048.png | 2048x2048 | 2215 |
| buy/icons/buy-icon-stake-2048.png | 2048x2048 | 1773 |
| buy/icons/buy-icon-tree-2048.png | 2048x2048 | 2629 |
| buy/loop/buy-terraces-still-16x9.png | 2048x1152 | 3047 |
| buy/placeholders/buy-placeholder-commercial-16x9.png | 2048x1152 | 2519 |
| buy/placeholders/buy-placeholder-farmland-3x4.png | 1536x2048 | 5357 |
| buy/placeholders/buy-placeholder-flat-16x9.png | 2048x1152 | 1918 |
| buy/placeholders/buy-placeholder-house-16x9.png | 2048x1152 | 2331 |
| buy/placeholders/buy-placeholder-plot-3x4.png | 1792x2400 | 7069 |
| buy/tiles/buy-tile-agricultural-land-4x5.png | 1856x2304 | 7601 |
| buy/tiles/buy-tile-commercial-plot-4x5.png | 1856x2304 | 6668 |
| buy/tiles/buy-tile-farmhouse-4x5.png | 1856x2304 | 7216 |
| buy/tiles/buy-tile-flat-4x5.png | 1536x1920 | 3729 |
| buy/tiles/buy-tile-house-4x5.png | 1536x1920 | 2887 |
| buy/tiles/buy-tile-residential-plot-4x5.png | 1536x1920 | 5279 |
| jobs/hero/jobs-hero-16x9-start-clean.png | 2752x1536 | 5086 |
| jobs/hero/jobs-hero-16x9-start.png | 2048x1152 | 1744 |
| jobs/hero/jobs-hero-9x16-start.png | 1536x2752 | 5789 |
| jobs/hero/jobs-hero-loop-16x9-1080p.mp4 | video | 4662 |
| jobs/hero/jobs-hero-loop-9x16-1080p.mp4 | video | 2908 |
| jobs/icons/jobs-icon-chef-hat-2048.png | 2048x2048 | 2570 |
| jobs/icons/jobs-icon-delivery-box-2048.png | 2048x2048 | 2500 |
| jobs/icons/jobs-icon-handshake-2048.png | 2048x2048 | 2402 |
| jobs/icons/jobs-icon-headset-2048.png | 2048x2048 | 2710 |
| jobs/icons/jobs-icon-id-card-2048.png | 2048x2048 | 2321 |
| jobs/icons/jobs-icon-laptop-2048.png | 2048x2048 | 2435 |
| jobs/icons/jobs-icon-no-fee-coin-2048.png | 2048x2048 | 2400 |
| jobs/icons/jobs-icon-shop-bag-2048.png | 2048x2048 | 2579 |
| jobs/icons/jobs-icon-wrench-2048.png | 2048x2048 | 2493 |
| jobs/placeholders/jobs-placeholder-cafe-3x4.png | 1536x2048 | 2539 |
| jobs/placeholders/jobs-placeholder-delivery-hub-3x4.png | 1536x2048 | 2565 |
| jobs/placeholders/jobs-placeholder-office-3x4.png | 1536x2048 | 2617 |
| jobs/placeholders/jobs-placeholder-warehouse-3x4.png | 1536x2048 | 2646 |
| jobs/placeholders/jobs-placeholder-workshop-3x4.png | 1536x2048 | 2999 |
| jobs/tiles/jobs-tile-bpo-4x5.png | 1536x1920 | 2737 |
| jobs/tiles/jobs-tile-delivery-4x5.png | 1536x1920 | 2672 |
| jobs/tiles/jobs-tile-hospitality-4x5.png | 1536x1920 | 2781 |
| jobs/tiles/jobs-tile-internships-4x5.png | 1536x1920 | 3018 |
| jobs/tiles/jobs-tile-labour-warehouse-4x5.png | 1536x1920 | 3579 |
| jobs/tiles/jobs-tile-retail-4x5.png | 1536x1920 | 3191 |
| jobs/tiles/jobs-tile-skilled-trades-4x5.png | 1536x1920 | 2760 |
| jobs/tiles/jobs-tile-tech-office-4x5.png | 1536x1920 | 1852 |

Total masters: 112.

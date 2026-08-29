# HabitatSpot assets — inventory and review (28 Aug 2026)

Folder rule: `assets/{mode}/{section}/{mode}-{section}-{asset}-{variant}.{ext}`
Originals are kept as delivered (renamed only). Derived files (WebP icons) sit in `webp/`.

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
| stay-hero-first-16x9.png (1672×941) | approved | poster + Flow first frame |
| stay-hero-first-9x16.png (941×1672) | approved | mobile poster |
| stay-hero-mid-16x9.png (1376×768) | approved (soft) | reduced-motion still; 1K only — regenerate at 2K if Nano Banana Pro is available (optional) |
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
All clips: 720p, 24 fps, 8 s, "Veo" watermark bottom-right → removed by a 4 % crop on all sides during frame extraction (invisible under object-fit: cover). Optional: re-render the 16:9 finals on Quality tier at 1080p.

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

## Direction change (29 Aug) — see HabitatSpot-Blueprint/HabitatSpot-Directors-Cut.html
- No more frame-scrub sequences. Heroes become realistic 8 s video loops generated on Higgsfield; scroll motion is code.
- All four directors independently judged the Stay hero clips A/B (room assembling) as the "AI look" → **retire them** (keep files; not used). Curtain loops stay as a small accent; bed + lamp turntable retired.
- Kept and still used: clay icon sets, Stay tiles, placeholder photos, handover-hands still, parents-visiting stills.

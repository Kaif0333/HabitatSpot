# assets — master pictures and clips

Three states. A file is in exactly one of them.

| Folder | State | In git | Who writes here |
|---|---|---|---|
| `{mode}/{section}/` | **Approved.** The source of truth. | Yes | the media workflow, once the founder has approved |
| `_review/{batch}/{group}/` | **In review.** Candidates, contact sheets, review packages, checks. | No | generation runs and QA |
| `_superseded/`, and `originals/` or `alternates/` beside a master | **Superseded.** Decided against or as delivered; kept, never used. | No | the media workflow, when something is retired |

A leading underscore always means "not shipped and not tracked" — every `_*` folder under `assets/` is ignored by the repository's rules.

Modes: `shared`, `stay`, `buy`, `jobs`. Sections follow the plan's asset families: `hero`, `loop`, `tiles`, `placeholders`, `lifestyle`, `icons`, `turntable`, `chooser`, `safety`, `broll`, `extras`.

File names: `{mode}-{name}-{ratio-or-size}[-{qualifier}].{ext}` — for example `shared-icon-house-1254.png`, `stay-tile-flat-4x5.png`, `buy-hero-16x9-start.png`, `stay-curtain-loop-16x9-720p.mp4`. A master is never named `-candidate`, `-v2` or `-final`, and never carries a date. Existing files keep the names they have; the rule applies to everything filed from now on.

Promoting a candidate is a **rename and copy** into `{mode}/{section}/`, never a move: the review pool has to stay complete so a run is never repeated.

Masters are not served directly. Web-ready copies live in `habitatspot/public/assets/` (pictures) and `habitatspot/public/media/` (loops, prepared by `habitatspot/scripts/video_prep.py`). Per-file approval notes are in `INVENTORY.md`.

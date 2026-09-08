# HabitatSpot

Stays, property and jobs — direct from owners and employers. No brokers, no hidden fees.

## Repository map

| Path | What it is | In git |
|---|---|---|
| `habitatspot/` | The web app: Next.js 16, TypeScript, Tailwind v4, shadcn/ui, Motion, GSAP, React Three Fiber, MapLibre. Engineering and design rules are in `habitatspot/AGENTS.md`. | Yes |
| `habitatspot/docs/` | Product documents: `goal.md`, `prd.md`, `specifications.md`, `roadmap.md`, `status.md`, `decisions.md`, `seo-plan.md`, and the founder's stage reviews. | Yes |
| `habitatspot/public/` | Everything the site serves: web-ready pictures, encoded video loops with their posters, app icons and launch images. | Yes |
| `assets/` | Approved master pictures and clips, organised as `{mode}/{section}/…`. `assets/README.md` explains the folder; `assets/INVENTORY.md` is the per-file review log. | Masters only |

Working folders inside `assets/` — `_review/` (candidates awaiting a decision), `_superseded/` (retired picks), and any `originals/` or `alternates/` beside a master — stay on the working machine and are never committed. Product planning documents are kept on the working machine too and are not part of this repository.

## Working on the app

```bash
cd habitatspot
npm install
npm run dev                 # http://localhost:3000 — /gallery shows every code-built visual
npm run build               # production build (a gate)
node scripts/shots.mjs      # screenshot gate (needs `npm run start` on :3000) -> habitatspot/reports/shots
node scripts/audit.mjs      # JS budget, accessibility and reduced-motion gate -> habitatspot/reports/audit
```

## Working on media

```bash
cd habitatspot
pip install imageio-ffmpeg pillow
python scripts/video_prep.py <clip> public/media/<mode>/<name> [--crop 4 | --pingpong]
node scripts/export-icons.mjs http://localhost:3000    # rebuilds public/icons and public/splash
```

## Build stages

Work ships in approved stages — 20 / 50 / 80 / 100 % — first the code visuals (complete), then the generated media, then the pages. See `habitatspot/docs/roadmap.md` and `habitatspot/docs/status.md`.

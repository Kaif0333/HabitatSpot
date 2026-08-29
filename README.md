# HabitatSpot

Stays, property and jobs — direct from owners and employers. No brokers, no hidden fees.

## Repository layout

| Path | What it is |
|---|---|
| `habitatspot/` | The web app (Next.js 16, TypeScript, Tailwind v4, shadcn/ui, Motion, GSAP, React Three Fiber). |
| `habitatspot/docs/` | Product documents: `goal.md`, `prd.md`, `specifications.md`, `roadmap.md`, `status.md`, `decisions.md`. |
| `HabitatSpot-Blueprint/` | Planning documents (sitemap, brand bible, asset shot lists, pre-build checklists) as standalone HTML plus their source data. |
| `assets/` | Approved generated visual assets, organised as `{mode}/{section}/…` with `INVENTORY.md` as the review log. |

## Working on the app

```bash
cd habitatspot
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
node scripts/shots.mjs   # Playwright screenshots of /gallery (needs `npm run start` on :3000)
```

`/gallery` shows every code-built visual for review. Engineering and design rules live in `habitatspot/AGENTS.md`.

## Build stages

Work ships in approved stages — 20 / 50 / 80 / 100 % — first for the code visuals, then for the pages. See `habitatspot/docs/roadmap.md` and `status.md`.

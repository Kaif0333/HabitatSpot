# habitatspot — the web app

Next.js 16 · TypeScript · Tailwind v4 · shadcn/ui · Motion · GSAP · React Three Fiber · MapLibre.

- `npm install`, then `npm run dev` — http://localhost:3000. `npm run build` for production.
- `/gallery` shows every code-built visual for review; `/icon-export` is the icon and launch-image sheet.
- Gates, in order, before a stage is shown: `npx tsc --noEmit`, `npx eslint .`, `npm run build`, `node scripts/shots.mjs`, `node scripts/audit.mjs`. Their output goes to `reports/`, which is never committed.
- `public/` holds only what the site serves. Approved masters live in `../assets/`; `scripts/video_prep.py` turns a master clip into the files `public/media/` serves.
- Engineering and design rules: `AGENTS.md`. Product documents: `docs/`.

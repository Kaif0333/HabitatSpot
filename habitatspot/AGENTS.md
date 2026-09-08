<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# HabitatSpot — engineering rules

- **Product:** three modes (Stay & Rentals / Buy & Sell Property / Jobs) switched by a liquid-glass toggle; the mode lives in the URL (`/stay`, `/buy`, `/jobs`) and on `<html data-mode>`. One account. On-site chat with contact masking. Premium + Spotlight are the only revenue. Zero liability: never handle money between users; every badge is "owner-declared".
- **Design tokens:** colour ONLY via `--hs-*` variables / `hs-*` Tailwind classes (`src/app/globals.css`). Never hard-code a mode colour. Light base + `.dark`. Coloured text on a ground or surface uses `text-hs-accent-ink` (4.5:1 or better); `--hs-accent` is for fills and buttons. Text ON a solid accent fill uses `text-hs-on-accent` and nothing else (never `text-white`, `text-hs-cream` or `text-hs-ink` on `bg-hs-accent`); hover on an accent fill lifts or brightens, never darkens. Motion tokens `--hs-dur-*`, `--hs-ease-*`. Glass (`.hs-glass`) is for floating controls only — never content.
- **Type:** display = Bricolage Grotesque (`.hs-display`), body = Geist, mono = Geist Mono.
- **Motion:** `motion/react` for micro-interactions, GSAP for timelines/scroll, R3F only for the few 3D objects. Transform/opacity only. Honour `useMode().reducedMotion`. No frame-scrub image sequences; heroes are video loops with posters.
- **Taste, not templates:** every screen must pass a "would a designer at Apple or Airbnb ship this?" check. Nothing generic: no default shadcn look left untouched, no centered-everything, no rounded-lg-everywhere, no gradient heroes, no purple-blue, no emoji as icons, no placeholder copy. Specific, warm, real photography, deliberate type scale, one idea per section. Components borrowed from registries (shadcn, 21st.dev, Aceternity free, Skiper) are restyled with the tokens until their origin is invisible.
- **Banned effects:** aurora, beams, meteors, sparkles, spotlight cards, glowing borders, 3D tilt cards, typewriter headlines, logo marquees, neon/dark-SaaS looks. Card hover = 2px lift + shadow.
- **Gallery:** every code visual registers in `src/gallery/registries/<group>.tsx` (`entries: GalleryEntry[]`) with plain-English `usedWhere` / `technique` / `notes` for a non-technical founder. Components live in `src/components/visuals/<group>/`.
- **Do NOT add:** separate backend server, Prisma/Drizzle, GraphQL/tRPC, Redis, Firebase, Clerk/NextAuth, Stream/Sendbird, Algolia, WhatsApp/SMS vendors, Google Maps on ordinary pages, React Native, Spline runtime, Storybook.
- **Gates:** `npx tsc --noEmit`, `npx eslint`, `npm run build`, then `node scripts/shots.mjs` (Playwright screenshots) and `node scripts/audit.mjs` (JS budget, accessibility, reduced motion), then a taste/anti-slop review, before the founder sees a stage. Both gates write to `reports/`, which is never committed. Founder approves each stage (20/50/80/100 %) in `/gallery`.
- **Docs:** `docs/goal.md`, `prd.md`, `specifications.md`, `roadmap.md`, `status.md`, `decisions.md` are the source of truth; update `status.md` at the end of every stage.
- **Tools (not gates):** `scripts/export-icons.mjs` regenerates `public/icons` and `public/splash`; `scripts/video_prep.py` prepares every video loop.
- **Static files:** `public/` holds only what the site serves. Never copy a master picture or clip into `public/` by hand — masters live in `../assets/` and are converted on the way in.
- **Git:** author is Kaif0333; plain commit messages, no tool attribution or trailers.

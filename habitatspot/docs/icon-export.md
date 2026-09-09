# App icon, splash and PWA manifest exports

Plain-English guide to the icon files, how they are made, and how they are linked from `src/app/layout.tsx`.

## What exists

Everything below is a pixel-exact screenshot of the same `AppIcon` component the gallery shows (`src/components/visuals/svg/AppIconPreview.tsx`). Nothing is hand-drawn, so the home-screen icon and the gallery preview can never drift apart.

| File | Size | Shape | Used by |
|---|---|---|---|
| `public/icons/icon-1024.png` | 1024 × 1024 | full-bleed square | Store listings (App Store / Play), social previews. Stores cut their own corner. |
| `public/icons/icon-512.png` | 512 × 512 | squircle, clear corners | PWA install prompt and desktop app icon. |
| `public/icons/icon-192.png` | 192 × 192 | squircle, clear corners | PWA icon at small sizes. |
| `public/icons/apple-touch-icon-180.png` | 180 × 180 | full-bleed square | iPhone / iPad home screen. iOS applies its own rounded mask. |
| `public/icons/maskable-512.png` | 512 × 512 | full-bleed square, pin at 56 % | Android adaptive icon. The pin sits well inside the 80 % safe circle, so any launcher shape (circle, squircle, teardrop) keeps it whole. |
| `public/splash/splash-WxH.png` | 12 files | Stay neutral `#faf6f0`, icon at 22 % of the short edge | iOS launch images (the picture shown while the app opens). |
| `/manifest.webmanifest` (built by `src/app/manifest.ts`) | | | Tells Android / Chrome the app name, colours and which icons to use. |

Splash sizes (portrait and a landscape twin of each): 1284×2778, 1170×2532, 1125×2436, 828×1792, 750×1334, 2048×2732.

All icons are **mode-neutral**: the warm Stay neutral (`#faf6f0` → `#efe6da`) with the Stay accent pin. That is deliberate. An app icon cannot change when the user switches mode, so it always shows the brand's home colour.

Note for the existing `viewport.themeColor` in `layout.tsx`: it stays as is (`#faf6f0` light / `#161412` dark). The manifest's `theme_color` is `#e76f51` (Stay accent) as requested and only affects the installed-app title bar on Android.

## Link tags in `src/app/layout.tsx`

Add these to the `metadata` export. Next.js turns them into the right `<link>` tags.

```ts
export const metadata: Metadata = {
  // ...existing fields
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "HabitatSpot",
    statusBarStyle: "default",
    startupImage: [
      { url: "/splash/splash-1284x2778.png", media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/splash-2778x1284.png", media: "(device-width: 428px) and (device-height: 926px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" },
      { url: "/splash/splash-1170x2532.png", media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/splash-2532x1170.png", media: "(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" },
      { url: "/splash/splash-1125x2436.png", media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)" },
      { url: "/splash/splash-2436x1125.png", media: "(device-width: 375px) and (device-height: 812px) and (-webkit-device-pixel-ratio: 3) and (orientation: landscape)" },
      { url: "/splash/splash-828x1792.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/splash-1792x828.png", media: "(device-width: 414px) and (device-height: 896px) and (-webkit-device-pixel-ratio: 2) and (orientation: landscape)" },
      { url: "/splash/splash-750x1334.png", media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/splash-1334x750.png", media: "(device-width: 375px) and (device-height: 667px) and (-webkit-device-pixel-ratio: 2) and (orientation: landscape)" },
      { url: "/splash/splash-2048x2732.png", media: "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: portrait)" },
      { url: "/splash/splash-2732x2048.png", media: "(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: landscape)" },
    ],
  },
};
```

If you prefer raw HTML, the equivalent tags are:

```html
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="HabitatSpot">
<link rel="apple-touch-startup-image" href="/splash/splash-1170x2532.png"
      media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait)">
<!-- one line per splash file, media query as in the list above -->
```

The existing `src/app/favicon.ico` and `public/favicon.svg` keep working; nothing there changes.

## How to re-run the export

Run this whenever the icon design changes (the mark, the gradient, the sizes).

1. Start the app: `npm run dev` (note the port it prints, usually 3000).
2. In a second terminal: `node scripts/export-icons.mjs http://localhost:3000`
3. The script opens `/icon-export`, screenshots every stage, and prints one line per file with its size in pixels and kilobytes. It exits with an error if any file has the wrong size or is over 2 MB.

Where things live:

- `src/app/icon-export/IconExportSheet.tsx` is the list of files and sizes. Add a size there and the script picks it up; the script itself never needs editing.
- `src/app/icon-export/page.tsx` is the route. It is marked `noindex`, so search engines ignore it. It is safe to open in a browser to eyeball the sheet.
- `scripts/export-icons.mjs` is the Playwright capture. It forces Stay + light mode, hides the Next.js dev badge, waits for colours to settle, and clips each stage from the viewport (no scaling).

## Checks after a re-run

- Open `public/icons/icon-192.png`: corners must be transparent, not white.
- Open `public/icons/maskable-512.png`: the pin must sit comfortably inside a circle drawn at 80 % of the square.
- Open one splash: the icon should be small and centred with a soft shadow, on the warm neutral.
- `git status` should show only the PNGs you expected to change.

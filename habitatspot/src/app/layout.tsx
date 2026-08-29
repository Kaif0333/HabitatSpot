import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { ModeProvider } from "@/components/mode/ModeProvider";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: { default: "HabitatSpot", template: "%s · HabitatSpot" },
  description: "Stays, property and jobs — direct from owners and employers. No brokers, no hidden fees.",
  applicationName: "HabitatSpot",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf6f0" },
    { media: "(prefers-color-scheme: dark)", color: "#161412" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before paint so the stored mode/theme never flashes.
const bootScript = `(function(){try{var m=localStorage.getItem('hs:mode');var p=location.pathname.split('/')[1];var mode=(p==='stay'||p==='buy'||p==='jobs')?p:(m||'stay');document.documentElement.dataset.mode=mode;var t=localStorage.getItem('hs:theme');var d=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-mode="stay"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-hs-ground text-hs-ink">
        <ModeProvider>{children}</ModeProvider>
      </body>
    </html>
  );
}

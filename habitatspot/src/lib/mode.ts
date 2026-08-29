export const MODES = ["stay", "buy", "jobs"] as const;
export type Mode = (typeof MODES)[number];

export const MODE_META: Record<
  Mode,
  { label: string; short: string; tagline: string; accent: string; accent2: string; ground: string }
> = {
  stay: {
    label: "Stay & Rentals",
    short: "Stay",
    tagline: "A room that's ready when you are.",
    accent: "#e76f51",
    accent2: "#f4a261",
    ground: "#faf6f0",
  },
  buy: {
    label: "Buy & Sell Property",
    short: "Buy",
    tagline: "Land and homes, straight from the owner.",
    accent: "#1f6f5f",
    accent2: "#2a9d8f",
    ground: "#f2efe9",
  },
  jobs: {
    label: "Jobs",
    short: "Jobs",
    tagline: "Any work, near you.",
    accent: "#3a5bff",
    accent2: "#7b61ff",
    ground: "#f5f7fb",
  },
};

export function isMode(v: unknown): v is Mode {
  return typeof v === "string" && (MODES as readonly string[]).includes(v);
}

export function modeFromPath(pathname: string | null | undefined): Mode | null {
  const seg = (pathname ?? "").split("/")[1];
  return isMode(seg) ? seg : null;
}

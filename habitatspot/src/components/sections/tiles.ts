import { MODE_REGISTRY, type Mode, type ModeCategory } from "@/features/mode-registry";

/**
 * Which approved photograph belongs to which category.
 *
 * Plain English: the category tiles on the three home pages are real
 * photographs, approved in the asset review and converted into the small web
 * format (WebP) that lives under `public/assets/<mode>/tiles`. The file names
 * were fixed during that review and they do not always match the category's
 * piece of the web address — "short stay" was shot and approved as
 * `remote-stay`, "telecalling and BPO" as `bpo`. Rather than rename approved
 * artwork or bend the addresses, the two are matched here, once, in the open.
 *
 * A category with no line in this table has no approved photograph yet. It is
 * NOT given an empty box or a stock picture: the tile grid simply leaves it
 * out and the section offers it as a plain link instead (see `copy.ts`).
 */
const TILE_FILE: Record<Mode, Readonly<Record<string, string>>> = {
  stay: {
    "single-room": "stay-tile-single-room-4x5.webp",
    "pg-shared": "stay-tile-pg-shared-4x5.webp",
    flat: "stay-tile-flat-4x5.webp",
    house: "stay-tile-house-4x5.webp",
    villa: "stay-tile-villa-4x5.webp",
    // approved under the name "remote stay"; the category is "short stay"
    "short-stay": "stay-tile-remote-stay-4x5.webp",
  },
  buy: {
    "residential-plot": "buy-tile-residential-plot-4x5.webp",
    "agricultural-land": "buy-tile-agricultural-land-4x5.webp",
    "commercial-plot": "buy-tile-commercial-plot-4x5.webp",
    house: "buy-tile-house-4x5.webp",
    flat: "buy-tile-flat-4x5.webp",
    farmhouse: "buy-tile-farmhouse-4x5.webp",
  },
  jobs: {
    "tech-office": "jobs-tile-tech-office-4x5.webp",
    retail: "jobs-tile-retail-4x5.webp",
    delivery: "jobs-tile-delivery-4x5.webp",
    hospitality: "jobs-tile-hospitality-4x5.webp",
    // approved under the shorter name "bpo"
    "telecalling-bpo": "jobs-tile-bpo-4x5.webp",
    "skilled-trades": "jobs-tile-skilled-trades-4x5.webp",
    // approved with the two words the other way round
    "warehouse-labour": "jobs-tile-labour-warehouse-4x5.webp",
    internships: "jobs-tile-internships-4x5.webp",
    // "remote" has no photograph. See the note above.
  },
};

/** One category and the picture that stands for it. */
export type CategoryTile = ModeCategory & { src: string };

/**
 * The categories of one mode that have an approved photograph, in the order
 * the registry lists them. The order is the registry's, so the tiles and the
 * category pages can never drift apart.
 */
export function categoryTiles(mode: Mode): readonly CategoryTile[] {
  const files = TILE_FILE[mode];
  const tiles: CategoryTile[] = [];
  for (const category of MODE_REGISTRY[mode].categories) {
    const file = files[category.slug];
    if (!file) continue;
    tiles.push({ ...category, src: `/assets/${mode}/tiles/${file}` });
  }
  return tiles;
}

/** The categories that have no photograph yet, so a section can still link them. */
export function categoriesWithoutTile(mode: Mode): readonly ModeCategory[] {
  const files = TILE_FILE[mode];
  return MODE_REGISTRY[mode].categories.filter((category) => !files[category.slug]);
}

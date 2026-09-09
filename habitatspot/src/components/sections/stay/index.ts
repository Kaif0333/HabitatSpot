/**
 * The sections the Stay home page is made of, in one import.
 *
 * The page itself only ever needs `StayHome`; the rest are exported so the
 * review workbench and any later Stay page can reuse a single section without
 * rebuilding it.
 */

export { StayHome, type StayHomeProps } from "./Home";
export { StayHero, type StayHeroProps } from "./Hero";
export { StayNearby } from "./Nearby";
export { StayDuration } from "./Duration";
export { StayOwnerChat } from "./OwnerChat";
export { StayGuidesTeaser } from "./GuidesTeaser";
export {
  StaySearchPanel,
  StaySearchPanelSkeleton,
  type StaySearchPanelProps,
} from "./SearchPanel";
export { DURATION, GUIDES, HERO, NEARBY, OWNER_CHAT, SEARCH } from "./copy";

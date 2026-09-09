/**
 * The six sections Stay, Buy and Jobs share.
 *
 * A page imports what it needs from here. Each one takes the mode and nothing
 * else, reads its own words, and brings no vertical space of its own — the
 * page decides the rhythm between sections, with `gap-hs-section`.
 *
 * Six sections, six different shapes, on purpose:
 *
 *   CategoryTiles         a column of words beside a grid of photographs
 *   HowItWorks            a heading over a numbered row of three drawings
 *   TrustBento            four unequal panels
 *   SafetyStrip           a filled band, two columns, never moves
 *   OwnerCallToAction     a split band with the one ask on the page
 *   ZeroBrokeragePromise  three promises under three hairlines, never moves
 *
 * No two of them can be mistaken for each other, which is the rule: a page
 * never uses the same section shape twice.
 */

export { CategoryTiles, type CategoryTilesProps } from "./CategoryTiles";
export { HowItWorks, type HowItWorksProps } from "./HowItWorks";
export { OwnerCallToAction, type OwnerCallToActionProps } from "./OwnerCallToAction";
export { SafetyStrip, type SafetyStripProps } from "./SafetyStrip";
export { TrustBento, type TrustBentoProps } from "./TrustBento";
export { ZeroBrokeragePromise, type ZeroBrokeragePromiseProps } from "./ZeroBrokeragePromise";

export { Reveal, type RevealProps } from "./Reveal";
export { SectionHead, type SectionHeadProps } from "./SectionHead";
export { categoriesWithoutTile, categoryTiles, type CategoryTile } from "./tiles";
export {
  BROKERAGE_COPY,
  CATEGORY_COPY,
  HOW_IT_WORKS_COPY,
  OWNER_COPY,
  SAFETY_COPY,
  TRUST_COPY,
} from "./copy";

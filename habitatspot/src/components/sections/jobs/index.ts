/**
 * The Jobs home page, in one import.
 *
 * The page file at `src/app/(mode)/[mode]/page.tsx` renders `<JobsHome />` when
 * the mode is Jobs, and asks `jobsHomeMetadata()` for its title, description
 * and canonical link. Everything else in this folder is a section of that page
 * and is not meant to be used anywhere else.
 */

export { JobsHome, jobsHomeMetadata, type JobsHomeProps } from "./Home";

export { ApplyInThreeTaps } from "./ApplyInThreeTaps";
export { ForEmployers } from "./ForEmployers";
export { HeroStage } from "./HeroStage";
export { HiredHere } from "./HiredHere";
export { PostInSixtySeconds } from "./PostInSixtySeconds";
export { JobsSearchSection } from "./SearchSection";

export { APPLY_COPY, EMPLOYER_COPY, HERO_COPY, HIRED_COPY, POST_COPY, SEARCH_COPY } from "./copy";

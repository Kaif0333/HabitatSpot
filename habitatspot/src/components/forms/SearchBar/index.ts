/**
 * The search bar, in one import.
 *
 * A page needs two things from this folder: the bar itself, and — on the
 * server — `readSearchValues()`, which turns the address the visitor arrived
 * on into the answers the boxes should open with.
 */

export { SearchBar } from "./SearchBar";
export type { SearchBarProps, SearchBarTone } from "./SearchBar";

export {
  buildSearchQuery,
  currencyMark,
  formatSearchAmount,
  isEmptySearch,
  readSearchPoint,
  readSearchValues,
  searchSentence,
  POINT_KEYS,
} from "./query";
export type { SearchParamsInput, SearchValues, SearchWordingOptions } from "./query";

export { SEARCH_SHAPES, searchKeys, searchShape } from "./shapes";
export type {
  SearchField,
  SearchFieldKind,
  SearchOption,
  SearchShape,
} from "./shapes";

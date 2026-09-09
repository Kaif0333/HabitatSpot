/**
 * The sentences that are written once and never reworded.
 *
 * Plain English: the product specification (03-product-spec.md, sections 4.1
 * and 4.7) fixes the exact wording of a handful of sentences, because they are
 * what keeps the company on the right side of a line — we sell advertising
 * space, we are not a broker, and no money passes between two people through
 * us. If each page wrote its own version, one of them would eventually say
 * something slightly different, and the slightly different one is the one a
 * regulator would read.
 *
 * So they live here, as plain text, and every page imports them. Changing one
 * of these is a legal decision, not an editing decision.
 */

/**
 * The footer sentence, on every page. Verbatim from the specification,
 * section 4.1.
 */
export const ADVERTISING_MEDIUM_SENTENCE =
  "HabitatSpot is an advertising medium. We are not a broker, agent, promoter or employer, we never take a commission, and money never moves between users through this site.";

/**
 * The video credit, in the footer. Verbatim from the specification,
 * section 4.7. Several of the hero films on the site were made with a computer
 * rather than a camera, and saying so plainly is both honest and, in a growing
 * number of countries, required.
 */
export const COMPUTER_GENERATED_VIDEO_SENTENCE = "Some site videos are computer-generated.";

/**
 * The brand sentence, reused word for word wherever the company describes
 * itself. Verbatim from the specification, section 4.1.
 */
export const BRAND_SENTENCE =
  "HabitatSpot is a zero-brokerage marketplace where owners, sellers and employers deal directly with seekers — no brokers, no consultancy fees, with on-site chat and contact masking.";

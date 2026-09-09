import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";

import {
  LEGAL_DOC_SLUGS,
  currentVersion,
  isLegalDocSlug,
  legalDocument,
  type LegalDocSlug,
} from "@/content/legal";

import { pageMetadata } from "@/server/seo";

import { LegalDocumentView } from "./LegalDocumentView";

/**
 * The six legal documents: terms of use, privacy, cookies, community rules,
 * refunds and cancellation, and the accessibility statement.
 *
 * Plain English, because a founder may read this:
 *
 *  · One page file draws all six. The words themselves live in
 *    `src/content/legal/`, written as data rather than as markup, so a change
 *    to a document is a change to one small file and never to a page.
 *  · Every one of them is readable without an account. Nothing on this page
 *    reads a cookie, a session or the request, which is what lets the whole
 *    page be built once, in advance, and served from the cache for days.
 *  · Two blocks inside these documents are generated rather than typed: the
 *    processors table on the privacy page comes from the service register, and
 *    the list of what is stored on your device comes from the consent feature.
 *    A company or a cookie that is not in the code cannot appear on the page,
 *    and one that is in the code cannot be left off it.
 */

/**
 * All six addresses, built in advance at deploy time.
 *
 * Anything else under /legal/ is not a document we publish, so it is a page
 * that does not exist rather than an empty one.
 */
export function generateStaticParams(): { doc: LegalDocSlug }[] {
  return LEGAL_DOC_SLUGS.map((doc) => ({ doc }));
}

export async function generateMetadata({
  params,
}: PageProps<"/legal/[doc]">): Promise<Metadata> {
  const { doc } = await params;
  if (!isLegalDocSlug(doc)) return {};

  const document = legalDocument(doc);
  const version = currentVersion(doc);

  // The one builder in `src/server/seo` writes the title, the description, the
  // self-referencing canonical, the share picture and the indexing line, so
  // this page cannot quietly go missing a canonical the way a hand-written
  // head section can. The one thing it does not know is when the document last
  // changed, which is added on top.
  const base = pageMetadata({
    title: document.name,
    description: document.metaDescription,
    path: `/legal/${doc}`,
    ogType: "article",
  });

  return {
    ...base,
    openGraph: { ...base.openGraph, type: "article", modifiedTime: version.date },
  };
}

// See the note in this group's layout: the mode provider in the root layout
// reads the address, so an address with a changing piece in it is allowed to
// take a moment. The document itself is still built once and cached for days.
export const instant = false;

export default async function Page({ params }: PageProps<"/legal/[doc]">) {
  const { doc } = await params;
  if (!isLegalDocSlug(doc)) notFound();
  return <LegalDocumentBody slug={doc} />;
}

/**
 * The document itself, held in the cache for days.
 *
 * Legal pages change when somebody deploys a change and at no other time, so
 * this is the "fully pre-built" recipe from the build plan: nothing here reads
 * the request, so one rendering serves everybody until the next deployment.
 */
async function LegalDocumentBody({ slug }: { slug: LegalDocSlug }) {
  "use cache";
  cacheLife("days");

  const document = legalDocument(slug);

  return <LegalDocumentView document={document} />;
}

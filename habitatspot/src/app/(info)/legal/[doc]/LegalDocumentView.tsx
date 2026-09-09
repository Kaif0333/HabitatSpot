import Link from "next/link";

import { StorageKeyTable } from "@/features/consent";
import { formatDate } from "@/lib/format";
import { href } from "@/lib/href";
import {
  COMPANY_DETAIL_FACT_IDS,
  GRIEVANCE_FACT_IDS,
  LEGAL_DOCUMENTS,
  PROCESSOR_ROWS,
  PROCESSOR_COLUMNS,
  currentVersion,
  entityFact,
  noticeState,
  type EntityFactId,
  type LegalBlock,
  type LegalDocument,
  type LegalSection,
  type LegalSlot,
  type LegalVersion,
} from "@/content/legal";

/**
 * How a legal document is drawn.
 *
 * Plain English: one component draws all six documents, so terms and refunds
 * can never end up looking like two different websites. The look is deliberate
 * and it is not a blog post: numbered sections with the number hanging in the
 * margin, hairlines instead of boxes, one narrow column of text capped at the
 * reading width, and the version history printed at the foot of every page so
 * nothing can be quietly rewritten.
 *
 * There is no motion on these pages at all. A legal document that animates is
 * a legal document somebody is trying to make look friendly.
 */

/** Two digits, so the numbers in the margin line up: 01, 02 … 10. */
function sectionNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

/** A date, written out for a reader: "8 Sep 2026". */
function readableDate(iso: string): string {
  return formatDate(iso, { style: "short" });
}

/* ---------------------------------------------------------------------------
   The blocks
   ------------------------------------------------------------------------ */

function Paragraph({ text }: { text: string }) {
  // A paragraph may hold more than one paragraph's worth of text: the
  // processors introduction arrives as several, separated by a blank line.
  const parts = text.split("\n\n");
  return (
    <>
      {parts.map((part) => (
        <p key={part.slice(0, 48)} className="text-[16px] leading-[1.7] text-pretty text-hs-ink-2">
          {part}
        </p>
      ))}
    </>
  );
}

function BulletList({ items, ordered }: { items: readonly string[]; ordered?: boolean }) {
  const className =
    "flex flex-col gap-3 ps-6 text-[16px] leading-[1.7] text-hs-ink-2 marker:text-hs-accent-ink";

  if (ordered) {
    return (
      <ol className={`${className} list-decimal marker:font-medium`}>
        {items.map((item) => (
          <li key={item.slice(0, 48)} className="ps-1 text-pretty">
            {item}
          </li>
        ))}
      </ol>
    );
  }

  return (
    <ul className={`${className} list-disc`}>
      {items.map((item) => (
        <li key={item.slice(0, 48)} className="ps-1 text-pretty">
          {item}
        </li>
      ))}
    </ul>
  );
}

/**
 * A statement set apart from the prose — the sentences reused word for word
 * across the site, and the promises worth pausing on.
 */
function Callout({ label, text }: { label: string; text: string }) {
  return (
    <aside className="rounded-hs-photo border-s-2 border-hs-accent bg-hs-accent-soft px-6 py-5">
      <p className="text-[12px] leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
        {label}
      </p>
      <p className="mt-2 text-[17px] leading-[1.6] text-pretty text-hs-ink">{text}</p>
    </aside>
  );
}

/** Two columns. Two columns fit on a phone, so this really is a table. */
function PairsTable({
  termLabel,
  valueLabel,
  rows,
}: {
  termLabel: string;
  valueLabel: string;
  rows: readonly (readonly [string, string])[];
}) {
  return (
    <table className="w-full border-collapse text-[15px] leading-[1.6]">
      <thead>
        <tr className="border-b-2 border-hs-line">
          <th scope="col" className="w-2/5 py-2 pe-4 text-start font-medium text-hs-muted">
            {termLabel}
          </th>
          <th scope="col" className="py-2 text-start font-medium text-hs-muted">
            {valueLabel}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([term, value]) => (
          <tr key={term} className="border-b border-hs-line align-top last:border-b-0">
            <th scope="row" className="py-3 pe-4 text-start font-medium text-hs-ink">
              {term}
            </th>
            <td className="py-3 text-pretty text-hs-ink-2">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Three or more columns, drawn as a list of labelled records.
 *
 * A table that has to be dragged sideways on a phone is a table nobody reads,
 * and a legal page nobody can read is not a legal page.
 */
function RecordList({
  fields,
  rows,
}: {
  fields: readonly string[];
  rows: readonly { readonly title: string; readonly values: readonly string[] }[];
}) {
  return (
    <ul className="flex flex-col">
      {rows.map((row) => (
        <li
          key={row.title}
          className="flex flex-col gap-2 border-t border-hs-line py-4 first:border-t-0 first:pt-0"
        >
          <p className="text-[16px] leading-snug font-medium text-hs-ink">{row.title}</p>
          <dl className="flex flex-col gap-1.5 text-[15px] leading-[1.55]">
            {fields.map((field, index) => (
              <div key={field} className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
                <dt className="shrink-0 text-hs-muted sm:w-44">{field}</dt>
                <dd className="text-pretty text-hs-ink-2">{row.values[index] ?? ""}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}

/* ---------------------------------------------------------------------------
   The slots — the parts no document may write by hand
   ------------------------------------------------------------------------ */

/**
 * The processors table, printed from the service register.
 *
 * Not typed in, and it must never be: a company that is not in the register
 * cannot appear here, and a company that is in the register cannot be left
 * out. That is what makes the promise on the privacy page keepable.
 */
function ProcessorsTable() {
  return (
    <ul className="flex flex-col">
      {PROCESSOR_ROWS.map((row) => (
        <li
          key={row.id}
          className="flex flex-col gap-2 border-t border-hs-line py-5 first:border-t-0 first:pt-0"
        >
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[16px] leading-snug font-medium text-hs-ink">{row.name}</span>
            {row.ourOwn ? (
              <span className="rounded-hs-pill bg-hs-ground-2 px-2.5 py-0.5 text-[12px] text-hs-ink-2">
                Ours, not an outside company
              </span>
            ) : null}
          </p>
          <dl className="flex flex-col gap-1.5 text-[15px] leading-[1.55]">
            {PROCESSOR_COLUMNS.map((column) => (
              <div key={column.key} className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
                <dt className="shrink-0 text-hs-muted sm:w-52">{column.label}</dt>
                <dd className="text-pretty text-hs-ink-2">{row[column.key]}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}

/**
 * One company fact — the value, or the honest sentence explaining why it is
 * not there yet. Never a dash and never a stand-in.
 */
function FactRow({ id }: { id: EntityFactId }) {
  const fact = entityFact(id);
  const supplied = fact.value !== null;

  return (
    <div className="flex flex-col gap-0.5 border-t border-hs-line py-3 first:border-t-0 first:pt-0 sm:flex-row sm:gap-4">
      <dt className="shrink-0 text-[15px] text-hs-muted sm:w-52">{fact.label}</dt>
      <dd
        className={
          supplied
            ? "text-[15px] leading-[1.55] text-pretty text-hs-ink"
            : "text-[15px] leading-[1.55] text-pretty text-hs-ink-2"
        }
      >
        {supplied ? fact.value : fact.whileMissing}
      </dd>
    </div>
  );
}

/** Legal name, kind of business, registration number, tax number, address. */
function CompanyDetails() {
  return (
    <dl className="flex flex-col rounded-hs-card border border-hs-line bg-hs-surface px-6 py-5">
      {COMPANY_DETAIL_FACT_IDS.map((id) => (
        <FactRow key={id} id={id} />
      ))}
    </dl>
  );
}

/** The named officer, their backup, and the desk that answers within a day. */
function GrievanceContact() {
  return (
    <div className="flex flex-col gap-4">
      <dl className="flex flex-col rounded-hs-card border border-hs-line bg-hs-surface px-6 py-5">
        {GRIEVANCE_FACT_IDS.map((id) => (
          <FactRow key={id} id={id} />
        ))}
      </dl>
      <p className="text-[16px] leading-[1.7] text-hs-ink-2">
        The quickest route is the{" "}
        <Link
          href={href("/trust/grievance")}
          className="rounded-hs-bar font-medium text-hs-accent-ink underline underline-offset-4 focus-visible:hs-focus-ring"
        >
          grievance desk
        </Link>
        , which gives you a ticket number at once and works without an account.
      </p>
    </div>
  );
}

function Slot({ slot }: { slot: LegalSlot }) {
  switch (slot) {
    case "processors":
      return <ProcessorsTable />;
    case "storage-keys":
      return <StorageKeyTable />;
    case "company-details":
      return <CompanyDetails />;
    case "grievance-contact":
      return <GrievanceContact />;
  }
}

function Block({ block }: { block: LegalBlock }) {
  switch (block.kind) {
    case "paragraph":
      return <Paragraph text={block.text} />;
    case "list":
      return <BulletList items={block.items} ordered={block.ordered} />;
    case "callout":
      return <Callout label={block.label} text={block.text} />;
    case "pairs":
      return (
        <PairsTable termLabel={block.termLabel} valueLabel={block.valueLabel} rows={block.rows} />
      );
    case "records":
      return <RecordList fields={block.fields} rows={block.rows} />;
    case "slot":
      return <Slot slot={block.slot} />;
  }
}

/* ---------------------------------------------------------------------------
   The page's own furniture
   ------------------------------------------------------------------------ */

function Section({ section, index }: { section: LegalSection; index: number }) {
  return (
    <section
      id={section.id}
      aria-labelledby={`${section.id}-heading`}
      className="scroll-mt-24 border-t border-hs-line pt-8"
    >
      <h2
        id={`${section.id}-heading`}
        className="hs-display flex gap-4 text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
      >
        <span aria-hidden className="hs-tabular w-8 shrink-0 text-hs-muted tabular-nums">
          {sectionNumber(index)}
        </span>
        <span className="min-w-0">{section.heading}</span>
      </h2>
      <div className="mt-5 flex flex-col gap-5 md:ps-12">
        {section.blocks.map((block, blockIndex) => (
          <Block key={`${section.id}-${String(blockIndex)}`} block={block} />
        ))}
      </div>
    </section>
  );
}

/** What the page says about one version's email, in words rather than a colour. */
function noticeWords(version: LegalVersion): { label: string; tone: "material" | "quiet" } {
  const state = noticeState(version);
  switch (state.kind) {
    case "sent":
      return {
        label: `Material change · everyone with an account was emailed on ${readableDate(state.on)}`,
        tone: "material",
      };
    case "due":
      return {
        label:
          "Material change · the email to everyone with an account has not been sent yet",
        tone: "material",
      };
    case "not-owed":
      return { label: `Material change · ${state.because}`, tone: "material" };
    case "minor":
      return {
        label: "Minor change · nothing anybody agreed to was altered",
        tone: "quiet",
      };
  }
}

function VersionHistory({ versions }: { versions: readonly LegalVersion[] }) {
  return (
    <section
      id="version-history"
      aria-labelledby="version-history-heading"
      className="scroll-mt-24 border-t border-hs-line pt-8"
    >
      <h2
        id="version-history-heading"
        className="hs-display text-[22px] leading-tight font-semibold text-hs-ink md:text-[28px]"
      >
        What changed, and when
      </h2>
      <p className="mt-4 max-w-hs-prose text-[16px] leading-[1.7] text-hs-ink-2">
        Every version of this document is kept. Nothing here is ever rewritten without a line below
        saying what changed and on what day. A change that alters what you agreed to is emailed to
        everybody with an account.
      </p>

      <ol className="mt-7 flex flex-col">
        {versions.map((version) => {
          const notice = noticeWords(version);
          return (
            <li
              key={version.version}
              className="flex flex-col gap-2 border-t border-hs-line py-5 first:border-t-0 first:pt-0"
            >
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="hs-tabular text-[16px] font-medium text-hs-ink tabular-nums">
                  Version {version.version}
                </span>
                <time
                  dateTime={version.date}
                  className="hs-tabular text-[15px] text-hs-muted tabular-nums"
                >
                  {readableDate(version.date)}
                </time>
              </p>
              <p className="text-[15px] leading-[1.6] text-pretty text-hs-ink-2">
                {version.summary}
              </p>
              <p
                className={
                  notice.tone === "material"
                    ? "text-[13px] leading-[1.45] font-medium text-hs-warning-ink"
                    : "text-[13px] leading-[1.45] text-hs-muted"
                }
              >
                {notice.label}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** The contents rail, and the way to the other five documents. */
function DocumentRail({ document }: { document: LegalDocument }) {
  return (
    <nav
      aria-label="This document, and the others"
      // Each row is a 44-pixel target, so a long document makes a long rail.
      // While it is stuck to the top of the screen it scrolls inside itself,
      // so the last entry is always reachable.
      className="flex flex-col gap-8 lg:sticky lg:top-8 lg:max-h-[calc(100dvh-4rem)] lg:w-64 lg:shrink-0 lg:overflow-y-auto"
    >
      <div>
        <h2 className="text-[12px] leading-[1.3] font-medium tracking-[0.08em] text-hs-muted uppercase">
          On this page
        </h2>
        <ol className="mt-3 flex flex-col">
          {document.sections.map((section, index) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="hs-tap flex items-center gap-3 rounded-hs-bar text-[14px] leading-snug text-hs-ink-2 hover:text-hs-accent-ink focus-visible:hs-focus-ring"
              >
                <span aria-hidden className="hs-tabular shrink-0 text-hs-muted tabular-nums">
                  {sectionNumber(index)}
                </span>
                <span>{section.heading}</span>
              </a>
            </li>
          ))}
          <li>
            <a
              href="#version-history"
              className="hs-tap flex items-center gap-3 rounded-hs-bar text-[14px] leading-snug text-hs-ink-2 hover:text-hs-accent-ink focus-visible:hs-focus-ring"
            >
              <span aria-hidden className="hs-tabular shrink-0 text-hs-muted tabular-nums">
                —
              </span>
              <span>What changed, and when</span>
            </a>
          </li>
        </ol>
      </div>

      <div>
        <h2 className="text-[12px] leading-[1.3] font-medium tracking-[0.08em] text-hs-muted uppercase">
          The other documents
        </h2>
        <ul className="mt-3 flex flex-col">
          {LEGAL_DOCUMENTS.filter((other) => other.slug !== document.slug).map((other) => (
            <li key={other.slug}>
              <Link
                href={href(`/legal/${other.slug}`)}
                className="hs-tap flex items-center rounded-hs-bar text-[14px] leading-snug text-hs-ink-2 hover:text-hs-accent-ink focus-visible:hs-focus-ring"
              >
                {other.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

/** The line of facts under the heading: version, date, who it is for. */
function DocumentStamp({ document }: { document: LegalDocument }) {
  const version = currentVersion(document.slug);

  return (
    <dl className="mt-1 grid grid-cols-2 gap-x-8 gap-y-4 border-t border-hs-line pt-5 sm:grid-cols-3">
      <div className="flex flex-col gap-1">
        <dt className="text-[12px] leading-[1.3] font-medium tracking-[0.08em] text-hs-muted uppercase">
          Version
        </dt>
        <dd className="hs-tabular text-[15px] text-hs-ink tabular-nums">{version.version}</dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-[12px] leading-[1.3] font-medium tracking-[0.08em] text-hs-muted uppercase">
          Last updated
        </dt>
        <dd className="hs-tabular text-[15px] text-hs-ink tabular-nums">
          <time dateTime={version.date}>{readableDate(version.date)}</time>
        </dd>
      </div>
      <div className="col-span-2 flex flex-col gap-1 sm:col-span-1">
        <dt className="text-[12px] leading-[1.3] font-medium tracking-[0.08em] text-hs-muted uppercase">
          Who it is for
        </dt>
        <dd className="text-[15px] leading-snug text-pretty text-hs-ink">{document.who}</dd>
      </div>
    </dl>
  );
}

/** The whole document. */
export function LegalDocumentView({ document }: { document: LegalDocument }) {
  // No bottom padding for the docked mode bar here: the site frame already
  // leaves a phone-sized gap above the footer, and doing it twice left a band
  // of empty page.
  return (
    <div className="flex flex-col gap-12 lg:flex-row lg:items-start lg:gap-16">
      <article className="flex min-w-0 max-w-hs-prose flex-1 flex-col gap-10">
        <header className="flex flex-col gap-5">
          <p className="text-[12px] leading-[1.3] font-medium tracking-[0.08em] text-hs-accent-ink uppercase">
            Legal document
          </p>
          <h1 className="hs-display text-[30px] leading-[1.08] font-semibold md:text-[44px]">
            {document.name}
          </h1>
          <p className="text-[18px] leading-[1.5] text-pretty text-hs-ink-2 md:text-[20px]">
            {document.lead}
          </p>
          <DocumentStamp document={document} />
        </header>

        {document.sections.map((section, index) => (
          <Section key={section.id} section={section} index={index} />
        ))}

        <VersionHistory versions={document.versions} />
      </article>

      <DocumentRail document={document} />
    </div>
  );
}

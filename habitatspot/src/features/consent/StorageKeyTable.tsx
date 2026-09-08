import { CONSENT_CATEGORIES, storageKeysIn, type StorageKey, type StorageKind } from "./storage";

/**
 * Every single thing HabitatSpot keeps on a visitor's device, by name.
 *
 * Plain English: this is the body of the cookie page, and the same list can be
 * dropped into a person's privacy settings. It is drawn straight from
 * `storage.ts`, so the published page and the running code cannot disagree.
 *
 * It is written as a list rather than a four-column table on purpose: a table
 * that has to be scrolled sideways on a phone is a table nobody reads, and a
 * legal page that nobody can read is not a legal page.
 *
 * There is no session-replay row, because we buy no screen-recording service.
 * There is no advertising row either, beyond the line that says we have none.
 */

/** How the "where it is kept" line reads for each kind. */
const WHERE: Record<StorageKind, string> = {
  cookie: "A cookie on your device",
  device: "Your browser's own storage on this device",
  "in-page": "Held in the page only",
  server: "On our server, not on your device",
};

function StorageRow({ item: key }: { item: StorageKey }) {
  return (
    <li className="flex flex-col gap-2 border-t border-hs-line py-4 first:border-t-0 first:pt-0">
      <p className="font-mono text-[14px] leading-snug font-medium break-all text-hs-ink">
        {key.name}
      </p>
      <dl className="flex flex-col gap-1.5 text-[14px] leading-[1.5]">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="shrink-0 text-hs-muted sm:w-36">What it is for</dt>
          <dd className="text-pretty text-hs-ink-2">{key.purpose}</dd>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="shrink-0 text-hs-muted sm:w-36">How long it lasts</dt>
          <dd className="text-pretty text-hs-ink-2">{key.lifetime}</dd>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="shrink-0 text-hs-muted sm:w-36">Where it is kept</dt>
          <dd className="text-pretty text-hs-ink-2">{WHERE[key.kind]}</dd>
        </div>
        <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
          <dt className="shrink-0 text-hs-muted sm:w-36">How to change it</dt>
          <dd className="text-pretty text-hs-ink-2">{key.howToChange}</dd>
        </div>
      </dl>
    </li>
  );
}

export function StorageKeyTable() {
  return (
    <div className="flex flex-col gap-10">
      {CONSENT_CATEGORIES.map((category) => {
        const keys = storageKeysIn(category.id);

        return (
          <section key={category.id} aria-labelledby={`storage-${category.id}`} className="flex flex-col gap-3">
            <h3
              id={`storage-${category.id}`}
              className="hs-display text-[20px] leading-tight font-semibold text-hs-ink"
            >
              {category.title}
            </h3>
            <p className="max-w-hs-prose text-[15px] leading-[1.55] text-pretty text-hs-ink-2">
              {category.description}
            </p>
            <p className="text-[13px] font-medium text-hs-muted">
              {category.consentNeeded
                ? "Recorded only after you agree, and stopped the moment you change your mind."
                : "No permission is asked for this, because it is how the site works or it is your own setting."}
            </p>

            {keys.length > 0 ? (
              <ul className="mt-2 flex flex-col">
                {keys.map((key) => (
                  <StorageRow key={key.name} item={key} />
                ))}
              </ul>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

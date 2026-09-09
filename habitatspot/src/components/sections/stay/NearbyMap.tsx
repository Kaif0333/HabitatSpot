"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

/**
 * The neighbourhood map, brought in only when it is nearly on screen.
 *
 * Plain English: a real street map is a big piece of code — far bigger than
 * everything else on this page put together. Fetching it while somebody is
 * still reading the headline would make the page feel slow for a picture that
 * is nine tenths of the way down it. So this box does two things:
 *
 *  1. It reserves exactly the space the map will take, in the same shape the
 *     map uses (four-by-five on a phone, sixteen-by-nine above that), so
 *     nothing on the page moves when the map arrives.
 *  2. It only asks for the map's code once the box is within one screen of
 *     coming into view. Somebody who never scrolls that far never downloads it.
 *
 * The map itself is the approved gallery visual, unchanged: a real street map
 * recoloured to our tokens, with the place names hidden, one pulsing dot on the
 * junction at the centre, and a slow sideways drift. It cannot be dragged or
 * zoomed — it is a picture of a neighbourhood, not a control — so scrolling
 * past it on a phone never gets stuck. If the map cannot be drawn at all, it
 * shows its own tinted placeholder rather than an error.
 */

const NeighbourhoodMap = dynamic(
  () => import("@/components/visuals/maps/NeighbourhoodMap").then((m) => m.NeighbourhoodMap),
  { ssr: false },
);

/** How far ahead of the box we start fetching: one screen. */
const ROOT_MARGIN = "100% 0px";

export function NearbyMap() {
  const box = useRef<HTMLDivElement>(null);
  const [wanted, setWanted] = useState(false);

  useEffect(() => {
    const host = box.current;
    if (!host || wanted) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setWanted(true);
      },
      { rootMargin: ROOT_MARGIN },
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, [wanted]);

  return (
    <div ref={box} className="w-full">
      {wanted ? (
        <NeighbourhoodMap />
      ) : (
        // The same box the map will fill, so the page keeps its shape.
        <div
          aria-hidden="true"
          className="aspect-[4/5] w-full rounded-hs-card bg-hs-ground-2 sm:aspect-[16/9]"
        />
      )}
    </div>
  );
}

export default NearbyMap;

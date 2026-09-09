"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Hold a heavy piece of the page back until the reader is nearly at it.
 *
 * Plain English: three of the things on the Buy page are expensive — the real
 * satellite map, the 3D deed card and the slab comparison. Downloading all
 * three the moment somebody opens `/buy` would make the page slow for a
 * visitor who only ever reads the top of it. This wrapper keeps the space they
 * will occupy, and only asks for them once they are about a screen away, which
 * on any ordinary scroll is early enough that nobody ever waits.
 *
 * The caller sizes the space — with an aspect class, or with `minHeight` — so
 * nothing on the page jumps when the real thing arrives. What stands in the
 * space until then is also the caller's choice: for the map it is a tinted
 * still, which is what the map itself falls back to when imagery cannot load.
 */
export type LazyOnApproachProps = {
  children: ReactNode;
  /** What stands in the space until the real thing is fetched. */
  fallback?: ReactNode;
  /** The height the space must hold, in pixels, when a class does not set it. */
  minHeight?: number;
  /** How far ahead of the viewport to start fetching. */
  rootMargin?: string;
  className?: string;
};

export function LazyOnApproach({
  children,
  fallback = null,
  minHeight,
  rootMargin = "600px 0px",
  className = "",
}: LazyOnApproachProps) {
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = host.current;
    // No observer in this browser? Then show it straight away rather than
    // never — a missing feature must never hide content.
    if (!element || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setNear(true);
      },
      { rootMargin },
    );
    io.observe(element);
    return () => io.disconnect();
  }, [rootMargin]);

  return (
    <div ref={host} className={className} style={minHeight === undefined ? undefined : { minHeight }}>
      {near ? children : fallback}
    </div>
  );
}

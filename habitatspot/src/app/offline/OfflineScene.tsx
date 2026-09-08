"use client";

import { useSyncExternalStore } from "react";

import { SpotScene } from "@/components/visuals/spot/scenes/SpotScene";

/**
 * The moving part of the offline screen.
 *
 * Plain English: the words and the picture are the same every time, so the page
 * itself is built once and can be served from the visitor's own device. Only
 * two things here need the browser: the "Try again" button, and noticing the
 * moment the connection comes back, so we can say so instead of leaving
 * somebody pressing a button hopefully.
 */

/** Tell React to look again whenever the device gains or loses its connection. */
function subscribeToConnection(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** The browser's own answer. It is a hint, not a promise, which is why the button still exists. */
const connectionNow = () => navigator.onLine;

/**
 * What the page says before the browser has had a word. This screen is only
 * ever reached with no connection, so "offline" is the honest first paint.
 */
const connectionOnTheServer = () => false;

export function OfflineScene() {
  const online = useSyncExternalStore(
    subscribeToConnection,
    connectionNow,
    connectionOnTheServer,
  );

  return (
    <SpotScene
      variant="offline"
      title={online ? "You are back online" : "No connection"}
      body={
        online
          ? "The connection has come back. Load the page again and you will pick up where you were."
          : "Your device cannot reach us at the moment. Try again once you have a signal."
      }
      action={{ label: online ? "Carry on" : "Try again", onClick: () => location.reload() }}
    />
  );
}

export default OfflineScene;

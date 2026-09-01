MapLibre GL JS 6.6.0 worker files, copied verbatim from node_modules/maplibre-gl/dist/.
Turbopack cannot spawn the module worker MapLibre creates with new URL(..., import.meta.url), so
src/components/visuals/maps/mapShared.tsx points setWorkerUrl() at /vendor/maplibre/maplibre-gl-worker.mjs.
Re-copy both files whenever maplibre-gl is upgraded (the worker and the main bundle must match versions).
License: 3-Clause BSD (see node_modules/maplibre-gl/LICENSE.txt).

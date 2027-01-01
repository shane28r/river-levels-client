import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

/** The base map both maps use. */
export const MAP_STYLE_URL = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

/**
 * The script MapLibre draws the base map with, in a background worker. MapLibre looks for it next to
 * its own code, where a Vite build doesn't put it, so both maps have to be told where it is.
 */
export const MAP_WORKER_URL = workerUrl;

/** The zoom the station map opens at when it is centred on one station. */
export const STATION_ZOOM = 12;

/** The station map, centred on a point. */
export const mapLinkFor = (lat: number, lon: number): string => `/map?lat=${lat}&lon=${lon}`;

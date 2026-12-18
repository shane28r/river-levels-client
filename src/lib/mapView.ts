/** The base map both maps use. */
export const MAP_STYLE_URL = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

/** The zoom the station map opens at when it is centred on one station. */
export const STATION_ZOOM = 12;

/** The station map, centred on a point. */
export const mapLinkFor = (lat: number, lon: number): string => `/map?lat=${lat}&lon=${lon}`;

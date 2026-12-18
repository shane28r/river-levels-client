# UI tweaks: design

Design for [requirements.md](requirements.md). Every change stays inside the client. No new dependencies.

## Overview

| Req | Change | Where |
| --- | ------ | ----- |
| 1 | 48-hour recent graph, smaller EA limit | `CurrentReadingsGraph`, `api/floodApi.ts`, `StationPage`, `AboutPage`, README |
| 2 | 20 s EA timeout, one retry | `api/client.ts`, new `api/retry.ts`, `api/floodApi.ts` |
| 3 | Popup grace period | new `hooks/useHoverPopup.ts`, `StationMap` |
| 4 | Icons per station type, plus a key | new `lib/stationTypes.ts`, `StationMap` (IconLayer), new `StationMapKey` |
| 5 | Location map on the station page | new `components/location-map/LocationMap`, new `lib/mapView.ts`, `StationPage`, `StationDetails` |
| 6 | Plain-English units | new `lib/units.ts`, `lib/axis.ts`, both graphs, `StationDetails`, new `UnitNote` |
| 7 | About page sections | `AboutPage` |

```mermaid
flowchart TD
  subgraph pure["Pure modules (100% coverage)"]
    retry[api/retry.ts]
    units[lib/units.ts]
    types[lib/stationTypes.ts]
    view[lib/mapView.ts]
    axis[lib/axis.ts]
  end
  floodApi[api/floodApi.ts] --> retry
  floodApi --> ea[(EA API, 20 s timeout)]
  CRG[CurrentReadingsGraph] --> floodApi
  CRG --> axis
  DRG[DailyReadingsGraph] --> axis
  axis --> units
  CRG --> note[UnitNote]
  DRG --> note
  note --> units
  SD[StationDetails] --> units
  SP[StationPage] --> SD
  SP --> CRG
  SP --> DRG
  SP -. "React.lazy" .-> LM[LocationMap]
  LM --> view
  LM --> types
  MP[MapPage, lazy] --> SM[StationMap]
  SM --> hover[hooks/useHoverPopup.ts]
  SM --> types
  SM --> view
  SM --> key[StationMapKey]
  key --> types
```

## Requirement 1: 48 hours

- `CurrentReadingsGraph`: `HOURS = 48` and `subHours(new Date(), HOURS)` in place of `subDays(..., 7)`. The empty message becomes "No readings in the last 48 hours."
- `floodApi.ts`: `RECENT_READINGS_LIMIT = 600` (48 × 12 = 576 readings at five-minute intervals, plus a margin).
- Text: the `StationPage` heading becomes "Last 48 hours", and the About page and README say "48 hours" (four places in the README).

## Requirement 2: Timeout and retry

`client.ts`: `eaClient` timeout goes from `10_000` to `20_000`. `apiClient` keeps 10 s.

New `src/api/retry.ts` (pure, added to the 100% coverage list in `vite.config.ts`):

```ts
/** No response (timeout, network, CORS) or a 5xx, and not cancelled on purpose. */
export const isRetryable = (error: unknown): boolean =>
  !isCancelled(error) && classifyError(error).kind === 'unavailable';

/** Run a request; if it fails in a retryable way, run it once more and return that result. */
export const withRetry = async <T>(request: () => Promise<T>): Promise<T>;
```

`getRecentReadings` wraps its `eaClient.get` in `withRetry`. The retry happens inside the one promise that `useApiRequest` awaits, so the spinner simply stays up (2.5). A second failure goes to `useApiRequest` as it does today, which shows the existing message and Try again button (2.3). An abort makes axios throw `CanceledError`, which `isCancelled` already recognises, so a request the visitor left behind is never retried (2.4). The retry is immediate, with no back-off, because one try is all it gets. The worst wait is two timeouts, 40 s.

Retry lives in the API layer rather than in an axios interceptor, so that it shows up in one place and tests without the network.

## Requirement 3: Popup grace period

New hook `src/hooks/useHoverPopup.ts`:

```ts
export const POPUP_GRACE_MS = 400;
export const useHoverPopup = <T>() => ({
  item: T | null,                  // what the popup shows
  hover: (next: T | null) => void, // from deck.gl onHover
  popupHandlers: { onMouseEnter, onMouseLeave },
});
```

- `hover(item)` cancels any pending close and shows the item at once (3.1, 3.5).
- `hover(null)` and `onMouseLeave` schedule a close after `POPUP_GRACE_MS` (3.2, 3.4).
- `onMouseEnter` on the popup cancels the pending close (3.3).
- The timer is cleared on unmount.

`StationMap` spreads `popupHandlers` onto `.station-popup` and gives the `Popup` `offset={8}` and `closeOnClick={false}` (3.6). Why this happens today: the popup is a DOM element over the deck.gl canvas. As soon as the pointer leaves the point, or moves onto the popup, deck.gl reports no object, and the popup is removed straight away. At low zoom the gap between point and popup is larger than the point itself.

## Requirement 4: Icons and key

New `src/lib/stationTypes.ts` (pure, so it's covered by `lib/**`):

```ts
export type StationType = 'level' | 'flow' | 'rainfall' | 'other';
export interface StationTypeStyle { label: string; colour: string; iconUrl: string }

export const stationTypeOf = (parameter: string | undefined): StationType;
export const STATION_TYPES: Record<StationType, StationTypeStyle>; // in key order
```

| Type | Label | Colour | Glyph (white on a coloured disc) |
| ---- | ----- | ------ | -------------------------------- |
| level | River level | `#d32f2f` red | two wave lines |
| flow | Flow | `#2e7d32` green | right arrow |
| rainfall | Rainfall | `#1565c0` blue | raindrop |
| other | Other | `#757575` grey | small dot |

Each icon is a 32×32 SVG (a filled disc with a white outline and a white glyph), built as a string and turned into a `data:image/svg+xml,` URL with `encodeURIComponent`. That means no files and no downloads (4.5). The colours are deeper shades of today's pure red, green and blue, so the white glyphs can be read on them (4.2).

In `StationMap`, the `GeoJsonLayer` of circles becomes an `IconLayer` over the stations list:

```ts
new IconLayer<StationPoint>({
  id: 'stations',
  data: points,                    // { reference, label, position, type }
  getPosition: (p) => p.position,
  getIcon: (p) => ({ id: p.type, url: STATION_TYPES[p.type].iconUrl, width: 64, height: 64, anchorY: 32 }),
  sizeUnits: 'meters', getSize: 1500,
  sizeMinPixels: 12, sizeMaxPixels: 28,  // 4.3
  pickable: true, onHover: (info) => hover(info.object ?? null),
});
```

The icons are drawn at 64 px in the atlas so they stay sharp on retina screens, and `anchorY: 32` centres them on the station. The popup's position and properties come from the point rather than a GeoJSON feature, so `toFeatureCollection` becomes `toPoints`.

New `StationMapKey` (in `components/station-map/`) is an absolutely positioned `<ul aria-label="Key">` in the bottom-left corner, with one row per `STATION_TYPES` entry: the icon as an `<img alt="">` and its label (4.4). The MapLibre attribution stays bottom-right.

## Requirement 5: Location map

New `src/lib/mapView.ts` (pure), shared by both maps:

```ts
export const MAP_STYLE_URL = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
export const STATION_ZOOM = 12;
export const mapLinkFor = (lat: number, lon: number): string => `/map?lat=${lat}&lon=${lon}`;
```

New `src/components/location-map/LocationMap.tsx` with props `{ lat, lon, type: StationType }`:

- A `@vis.gl/react-maplibre` `Map` with `interactive={false}` (5.2), `initialViewState` at the station with zoom 11, a fixed height of 220 px, and `attributionControl={{ compact: true }}`.
- A `Marker` at the station showing that station type's icon (`<img alt="">`), so it matches the full map.
- A `Link` to `mapLinkFor(lat, lon)` laid over the whole map, with `aria-label="Show {label} on the full map"` and a visible caption bar "Show on the full map" (5.3, 5.4). A link is focusable and opens with Enter for free. The overlay leaves a strip clear at the bottom so the compact attribution can still be clicked.

`StationPage` loads it with `React.lazy(() => import('../../components/location-map/LocationMap'))` inside `<Suspense fallback={<LoadingSpinner />}>`, so MapLibre stays out of the main bundle (5.7). Vite puts MapLibre in a shared chunk that both maps use. The location map goes in the station details panel, below the table, and only renders when `details.location` is set (5.1, 5.6).

`StationDetails` keeps "Location" as plain `lat, lon` text, with no link (5.5).

## Requirement 6: Units

New `src/lib/units.ts` (pure):

```ts
export interface UnitInfo {
  symbol: string;            // what follows a number: "m", "m³/s", or the raw unit
  axisTitle?: string;        // for datum units: the whole axis title
  note?: string;             // one line for under a graph
}
export const unitInfo = (unit: string | null): UnitInfo | null;
```

Matching is case-insensitive.

| EA unit | symbol | axisTitle | note |
| ------- | ------ | ----------- | ---- |
| mASD | m | River level (m) | "Measured from the gauge's own zero point, not from sea level or the riverbed." |
| mAOD | m | River level above sea level (m) | "Measured above Ordnance Datum, which is roughly mean sea level." |
| m, mm | as is | | |
| m3/s | m³/s | | |
| l/s | l/s | | |
| anything else | as given | | |

- `lib/axis.ts` `valueAxisTitle(label, unit)`: for a datum unit it returns its `axisTitle`, so the label is replaced (6.1, 6.2). Otherwise it returns `{label} ({symbol})`, or just `label` when there is no unit (6.3, 6.4).
- New `components/common/UnitNote.tsx` renders `<p className="graph-note">{note}</p>` when `unitInfo(unit)?.note` exists, and nothing otherwise. Both graphs render it under the chart.
- `StationDetails` typical range uses `symbol`, for example "0.1 m to 1.2 m" (6.5).

## Requirement 7: About page

`AboutPage` gets two `<h2>` sections after "Data". This is the proposed wording, for Shane to change:

**Tech stack**
- Client: React 18 and TypeScript, built with Vite; React Router; MapLibre GL and deck.gl for the maps; Google Charts for the graphs; Vitest and Testing Library for tests; ESLint and Prettier.
- River Levels API: Python and FastAPI over PostgreSQL.

**Built with Claude Code**
> This project, both this client and the River Levels API, was built with [Claude Code](https://claude.com/claude-code), Anthropic's AI coding tool. Each feature went through written requirements, a design and a task plan, reviewed and approved before any code was written, and every change was reviewed before it was committed.

There are no repository links, employer or contact details (7.3, Decisions).

## Error handling

- EA: retry once, then the existing error message and Try again (Req 2).
- Location map tiles or style failing to load: MapLibre shows an empty map. The link still works, and the coordinates are still in the table. No extra handling.
- Icon images are data URLs, so they can't fail to fetch.
- Lazy chunk fails to load: the existing `ErrorBoundary` catches it, as it does for `MapPage`.

## Testing strategy

Unit tests (Vitest, jsdom):

- `api/retry.test.ts`: retryable vs not (network, 5xx, 4xx, cancel, abort, non-HTTP), one retry, gives up after two, no retry on success.
- `api/stationApi.test.ts`: the limit covers 48 hours, and `getRecentReadings` retries once.
- `hooks/useHoverPopup.test.ts` with fake timers: opens at once, closes after the grace period, stays while over the popup, switches between stations, leaves no timer on unmount.
- `lib/units.test.ts`, `lib/stationTypes.test.ts`, `lib/mapView.test.ts`, `lib/axis.test.ts`: every row of the tables above. Each SVG URL is a valid `data:image/svg+xml` URL and decodes to an `<svg`.
- `CurrentReadingsGraph` and `DailyReadingsGraph`: 48 hours; the "River level (m)" axis and its note for mASD.
- `StationDetails`: no "Show on map" link; the typical range reads "0.1 m to 1.2 m" for mASD.
- `LocationMap`, with `@vis.gl/react-maplibre` mocked (WebGL doesn't run in jsdom): the link's href and accessible name.
- `StationPage`, with `LocationMap` mocked: shown with a location, absent without one.
- `StationMapKey`: four rows with the right labels.
- `AboutPage`: both headings, the Claude Code link, and no "github.com" anywhere.

`npm run check` must pass, with 100% coverage on `src/api/retry.ts` as well as the existing pure modules.

`StationMap` and the real WebGL rendering can't run in jsdom. Shane checks them in a browser (`npm run dev`): the popup can be reached at zooms 6, 9 and 12, the icons and key look right, the location map shows and its click opens the full map, mASD and mAOD stations read well, and the About page reads well. The build output is checked so that MapLibre is not in the main `index-*.js` chunk.

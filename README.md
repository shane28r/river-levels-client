# River Levels client

A React app for exploring the Environment Agency's river, groundwater and rainfall monitoring stations in England. It shows every station on a map, and for each station its details, its readings over the last 48 hours, and the highest reading of each day over any 12-month window since January 2022.

## Features

- **Station search** on the home page: type two or more letters of a station's name, river, town or reference and pick from the suggestions with the mouse or keyboard (Up, Down, Enter, Escape; `/` jumps to the box). Matching words are highlighted, repeated searches answer at once from an in-page cache, and it works with screen readers.
- **Map** of every station with a location, each drawn as an icon for what it measures (river level, flow, rainfall or other), with a key. Hover a station to get a link to its page; the link stays open long enough to reach it.
- **Station page** with the station's details (river, town, area, typical range), a small map of where it is (click it to open the full map there), a graph of the last 48 hours, and a graph of daily maxima you can move a month at a time. Units such as mASD are labelled in plain English.
- **Patience with the EA**: its requests get 20 seconds, and a timeout, network failure or server error is retried once before an error is shown.
- **Clear errors**: an unknown station says so, and a service that can't be reached offers Retry.

## How it fits together

```mermaid
flowchart LR
  Browser["River Levels client<br/>(this repository)"]
  API["River Levels API<br/>/api/v1/stations…"]
  EA["Environment Agency<br/>real-time API"]
  Browser -- "station search, stations,<br/>station details, daily maxima" --> API
  Browser -- "last 48 hours<br/>of readings" --> EA
```

- The [River Levels API](https://github.com/shane28r/river-levels-api) serves station search, the station list, station details and daily maxima.
- The last 48 hours of readings come straight from the Environment Agency's [real-time flood-monitoring API](https://environment.data.gov.uk/flood-monitoring/doc/reference).
- Only `src/api/` talks to either service; a lint rule enforces it.

## Prerequisites

- Node.js `^20.19` or `>=22.12` (`.nvmrc` says 22, so `nvm use` picks it).
- The River Levels API running locally. See its README to start it; by default it listens on `http://localhost:8000`.

## Getting started

```bash
npm ci
npm run dev
```

Then open <http://localhost:5173>.

The client calls the API at `http://localhost:8000/api/v1/` unless told otherwise. To use another address, copy the example settings and edit them:

```bash
cp .env.example .env.local
# then set VITE_API_URL, for example VITE_API_URL=https://api.example.com/api/v1/
```

`.env.local` is ignored by git.

**CORS.** The API allows requests from `http://localhost:5173` by default, so no change is needed for local development. The dev server refuses to start on any other port for that reason. If you serve the client from another origin, add it to the API's `RIVER_LEVELS_CORS_ORIGINS` setting, for example `RIVER_LEVELS_CORS_ORIGINS='["https://rivers.example.com"]'`.

## Scripts

| Script               | What it does                                                    |
| -------------------- | --------------------------------------------------------------- |
| `npm run dev`        | Start the development server on port 5173                       |
| `npm run build`      | Type check and build for production into `dist/`                |
| `npm run preview`    | Serve the production build on port 4173                         |
| `npm run lint`       | ESLint (including the layer rule) and the Prettier format check |
| `npm run format`     | Apply ESLint fixes and Prettier formatting                      |
| `npm run typecheck`  | TypeScript in strict mode                                       |
| `npm test`           | Run the tests once, with coverage                               |
| `npm run test:watch` | Run the tests on every change                                   |
| `npm run check`      | Everything CI runs: lint, type check, tests, build              |

## Project structure

```
src/
├── api/          HTTP clients, response mapping, measure selection, error classification
├── lib/          Pure helpers: the 12-month date window, axis titles
├── hooks/        useApiRequest: cancellable request state
├── components/   Banner, graphs, station details, station map, shared pieces
├── pages/        Home, map, station and about pages
├── types/        The app's own types for stations and readings
├── App.tsx       Routes
└── main.tsx      Entry point
test/             Test setup and shared fixtures
```

## Testing and CI

Tests use [Vitest](https://vitest.dev/) and [Testing Library](https://testing-library.com/). They cover the mapping of API responses, which measure is shown, the date-window maths, error messages and Retry, request cancellation, and the station page's states. HTTP is stubbed, so the tests need neither service.

Two rules are enforced, as in the API:

- **Coverage**: the pure modules (`src/api/mappers.ts`, `measures.ts`, `errors.ts` and `src/lib/`) must stay at 100% coverage, or `npm test` fails.
- **Layers**: code outside `src/api/` may not import `axios` or call `fetch`, or `npm run lint` fails.

GitHub Actions runs lint, type check, tests, build and `npm audit` (shipped dependencies, high or critical) on every push and pull request. Dependabot proposes dependency updates weekly.

## Data and attribution

This uses Environment Agency flood and river level data from the real-time data API (Beta), available under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

Map tiles © [CARTO](https://carto.com/attributions), map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Graphs are drawn with Google Charts, which loads from Google when a station page opens.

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
- [Docker](https://docs.docker.com/get-docker/), only to build the [Docker image](#docker-image).
- [uv](https://docs.astral.sh/uv/), only to run the image release script's tests.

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

**CORS.** The API allows requests from `http://localhost:5173` by default, so no change is needed for local development. The dev server refuses to start on any other port for that reason. The [Docker image](#docker-image) needs no CORS setting. If you serve the client from another origin some other way, add it to the API's `RIVER_LEVELS_CORS_ORIGINS` setting, for example `RIVER_LEVELS_CORS_ORIGINS='["https://rivers.example.com"]'`.

## Scripts

| Script                 | What it does                                                    |
| ---------------------- | --------------------------------------------------------------- |
| `npm run dev`          | Start the development server on port 5173                       |
| `npm run build`        | Type check and build for production into `dist/`                |
| `npm run preview`      | Serve the production build on port 4173                         |
| `npm run lint`         | ESLint (including the layer rule) and the Prettier format check |
| `npm run format`       | Apply ESLint fixes and Prettier formatting                      |
| `npm run typecheck`    | TypeScript in strict mode                                       |
| `npm test`             | Run the tests once, with coverage                               |
| `npm run test:watch`   | Run the tests on every change                                   |
| `npm run test:release` | Test the image release script (needs `uv`)                      |
| `npm run check`        | Lint, type check, tests and build, as CI does                   |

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
docker/           nginx settings for the Docker image
scripts/          The image release script, which the GitHub workflows run
```

## Testing and CI

Tests use [Vitest](https://vitest.dev/) and [Testing Library](https://testing-library.com/). They cover the mapping of API responses, which measure is shown, the date-window maths, error messages and Retry, request cancellation, and the station page's states. HTTP is stubbed, so the tests need neither service.

Two rules are enforced, as in the API:

- **Coverage**: the pure modules (`src/api/mappers.ts`, `measures.ts`, `errors.ts` and `src/lib/`) must stay at 100% coverage, or `npm test` fails.
- **Layers**: code outside `src/api/` may not import `axios` or call `fetch`, or `npm run lint` fails.

GitHub Actions runs lint, type check, tests, build and `npm audit` (shipped dependencies, high or critical) on every push and pull request. Pull requests also build and check the [Docker image](#docker-image), and merges to `main` publish it. Dependabot proposes dependency updates weekly.

## Docker image

### Build and run it

With the API running on your machine on port 8000:

```bash
docker build --provenance=false --sbom=false -t river-levels-client .
docker run --rm -p 8080:8080 -e API_ORIGIN=http://host.docker.internal:8000 river-levels-client
```

Then open <http://localhost:8080>. The image holds the built site and nginx, which runs as a non-root user on port 8080. `GET /health` shows which build is running, such as `"version": "0.1.0-42"`.

### How it finds the API

Vite fixes the API's address when it builds the site, but promoting an image doesn't rebuild it. So the site in the image calls `/api/v1/` on whichever server it came from, and nginx passes everything under `/api/` on to the API. The browser only ever talks to one address, so CORS isn't involved.

| Variable     | Default           | Meaning                                                                                      |
| ------------ | ----------------- | -------------------------------------------------------------------------------------------- |
| `API_ORIGIN` | `http://api:8000` | Where nginx finds the API, with no path. The default is a Docker Compose service named `api` |

The client starts without the API, and finds it again after its container is replaced. Until then, requests for data get a `502`. `VITE_API_URL` has no effect on the image.

### Tags

Every merge to `main` that passes the checks publishes an ARM image to `river-levels/client` in Amazon ECR. Pull requests build and check the image, but don't publish it.

| Tag           | Moves?          | Meaning                                                                                   |
| ------------- | --------------- | ----------------------------------------------------------------------------------------- |
| `0.1.0-42`    | No              | The version in `package.json`, and the CI run that built it. The one to quote and promote |
| `sha-3f2a1c9` | No              | The commit it was built from                                                              |
| `latest`      | On every merge  | The newest build that passed the checks                                                   |
| `stable`      | Only by Promote | The build a server should run                                                             |

The CI run's summary page lists the tags it published. Build numbers have gaps, because pull requests and branches use them too. The API uses the same scheme, and its [ADR 0007](https://github.com/shane28r/river-levels-api/blob/main/docs/adr/0007-image-tags-and-promotion.md) gives the reasons. The two are versioned and promoted separately.

### Bump the version

In the pull request, run one of these and commit `package.json` and `package-lock.json`:

```bash
npm version patch --no-git-tag-version   # a fix
npm version minor --no-git-tag-version   # a feature
```

If you forget, the build number still makes the tag new.

### Promote and roll back

1. On GitHub, open **Actions**, then **Promote**, then **Run workflow**.
2. Leave the branch as `main`, type the version and build, such as `0.1.0-42`, and run it.

`stable` moves to that image, with nothing rebuilt. The summary shows which version was `stable` before. To roll back, run it again with that one. An unknown version fails and leaves `stable` where it was.

### GitHub settings

| Setting          | Where                                                                  | Value                           |
| ---------------- | ---------------------------------------------------------------------- | ------------------------------- |
| `AWS_ACCOUNT_ID` | **Settings → Secrets and variables → Actions**, as a repository secret | The 12-digit AWS account number |

No AWS key is stored. GitHub logs in for a short time through a role that only the `main` branches of this repository and the API's can use. The role and the image repository are set up in the separate `river-levels-infra` repository, which has to be applied first.

## Data and attribution

This uses Environment Agency flood and river level data from the real-time data API (Beta), available under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).

Map tiles © [CARTO](https://carto.com/attributions), map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Graphs are drawn with Google Charts, which loads from Google when a station page opens.

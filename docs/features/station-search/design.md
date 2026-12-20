# Station search: design (client)

Design for [requirements.md](requirements.md) (approved 2026-12-20). The API side is the River
Levels API's own `station-search` feature; this client follows its approved contract,
`GET /api/v1/search/stations`, summarised in section 3.

## 1. Overview

The home page gets a search box built as a WAI-ARIA combobox. As the visitor types, the query is
normalised, debounced for 150 ms, looked up in an in-page cache, and only then sent to the search
API. The newest response is mapped to the app's own `StationSuggestion` type and shown as a list of
suggestions. Choosing one navigates to `/station?ref=<reference>`.

No new dependencies. Everything is React 18, react-router 7, the existing axios `apiClient` and
the existing `useApiRequest` hook, which already cancels superseded requests and never shows an
older key's result.

```mermaid
flowchart TD
  HP[HomePage] --> SS[StationSearch<br/>combobox, keyboard, open/active state]
  SS --> USS[useStationSearch<br/>debounce, cache, keep-previous, slow flag]
  SS --> SR[SuggestionRow]
  SR --> HL[HighlightedText]
  SR --> ST[lib/stationTypes<br/>icon and colour]
  HL --> HLL[lib/highlight]
  USS --> SQ[lib/searchQuery<br/>normalise, terms, canSearch]
  USS --> CACHE[lib/lruCache]
  USS --> UAR[hooks/useApiRequest<br/>cancel, newest wins]
  UAR --> API[api/searchApi.searchStations]
  API --> MAP[api/mappers.toSearchResults]
  API --> CL[api/client.apiClient]
  CL -->|GET /api/v1/search/stations| RL[(River Levels API)]
  SS -->|navigate| STP[/station?ref=.../]
```

## 2. Files

| File | New or changed | What it holds |
| --- | --- | --- |
| `src/types/search.ts` | new | `StationSuggestion`, `SearchResults` |
| `src/api/searchApi.ts` | new | `searchStations(query, signal)`, `SEARCH_LIMIT = 8` |
| `src/api/mappers.ts` | changed | `ApiSearchResponse` types and `toSearchResults` |
| `src/lib/searchQuery.ts` | new | `normaliseQuery`, `queryTerms`, `canSearch`, `MIN_QUERY_LENGTH`, `MAX_QUERY_LENGTH` |
| `src/lib/highlight.ts` | new | `highlightSegments(text, terms)` and `highlightPrefix(text, terms)` |
| `src/lib/lruCache.ts` | new | `createLruCache<V>(capacity)` |
| `src/lib/routes.ts` | new | `stationUrl(reference)`; the map popup's link switches to it |
| `src/hooks/useDebouncedValue.ts` | new | Generic debounce hook |
| `src/hooks/useStationSearch.ts` | new | The search state machine (section 5) |
| `src/components/station-search/StationSearch.tsx` + `.css` | new | The combobox |
| `src/components/station-search/SuggestionRow.tsx` | new | One suggestion |
| `src/components/station-search/HighlightedText.tsx` | new | Renders segments with `<mark>` |
| `src/components/common/VisuallyHidden.tsx` + `.css` | new | Screen-reader-only text for the live region |
| `src/pages/home/HomePage.tsx` + `.css` | changed | New hero layout, `/` shortcut |
| `src/components/station-map/StationMap.tsx` | changed | Uses `stationUrl` (one line) |
| `src/pages/about/AboutPage.tsx`, `README.md` | changed | Mention the search |
| `vite.config.ts` | changed | `src/api/searchApi.ts` joins the 100% coverage list (`src/lib/**` and `mappers.ts` already are) |

## 3. API contract (from the API feature's approved design)

```
GET {VITE_API_URL}search/stations?q=<normalised query>&limit=8
Accept: application/json, application/problem+json
```

```json
{
  "query": "wye ross",
  "limit": 8,
  "total": 3,
  "results": [
    {
      "reference": "055002",
      "label": "Ross-on-Wye",
      "town": "Ross-on-Wye",
      "river_name": "River Wye",
      "location": { "latitude": 51.91, "longitude": -2.58 },
      "measures": [{ "id": "055002-level-stage-i-15_min-m", "parameter": "level", "qualifier": "Stage" }],
      "matched_on": "river_name"
    }
  ]
}
```

- `q` 2 to 100 characters after trimming, at least one letter or digit, no control characters
  (tab and newline included), else `422`. `limit` 1 to 25, default 10. Repeated or unknown
  parameters are a `422`. (Final contract, approved 2026-12-20: API design sections 5, 7 and 8.)
- Matching is case-insensitive word-prefix on label, river and town, prefix on reference; every term
  must match. Results come ranked, best first.
- No matches: `200` with `results: []`, `total: 0`. Database down: `503`. Errors are Problem
  Details with `Cache-Control: no-store`.
- Successful responses carry an `ETag`; the browser's HTTP cache handles it, the client adds nothing.
- The index behind it refreshes every 5 minutes, so a brand-new station may take that long to appear.
  The client's own cache (section 5.3) lives only as long as the page, so it adds nothing noticeable.

If the API's approved requirements change any of this, sections 3 and 4 change with them before
tasks.md is written.

## 4. Data model

```ts
// src/types/search.ts
import type { StationType } from '../lib/stationTypes';

export type MatchedField = 'reference' | 'label' | 'town' | 'riverName';

export interface StationSuggestion {
  reference: string;
  label: string;
  town: string | null;
  riverName: string | null;
  /** From the first measure's parameter, via stationTypeOf; no measures means 'other'. */
  stationType: StationType;
  matchedOn: MatchedField;
}

export interface SearchResults {
  /** The normalised query these results are for, as the API echoed it. */
  query: string;
  /** How many stations match in all, before the limit. */
  total: number;
  suggestions: StationSuggestion[];
}
```

```ts
// src/api/mappers.ts (raw types stay private to the API layer, as now)
interface ApiSearchResult {
  reference: string;
  label: string;
  town: string | null;
  river_name: string | null;
  location: ApiLocation | null; // not used by the suggestion row
  measures: ApiMeasure[];
  matched_on: 'reference' | 'label' | 'town' | 'river_name';
}

export interface ApiSearchResponse {
  query: string;
  limit: number;
  total: number;
  results: ApiSearchResult[];
}

export const toSearchResults = (raw: ApiSearchResponse): SearchResults => ({ ... });
```

`location` is dropped on purpose: the row doesn't show it and the station page loads its own.

## 5. Behaviour

### 5.1 Query normalising (`lib/searchQuery.ts`)

`normaliseQuery(text)` removes control characters, collapses runs of whitespace to one space and
trims, the same rules as the API, so the client never sends a query the API would reject or treat
differently. `canSearch(q)` is true when `q` has at least 2 characters and at least one letter or
digit (`/[\p{L}\p{N}]/u`), since the API answers `422` to a query such as `--`. Tabs and newlines
become spaces before control characters are stripped, so a pasted query never carries them. The input has `maxLength={100}`, so the 100-character
limit can't be exceeded either. `queryTerms(q)` splits on spaces and lower-cases, for highlighting.

### 5.2 Debounce (`hooks/useDebouncedValue.ts`)

`useDebouncedValue(value, 150)` returns the value once it has stopped changing for 150 ms. One
exception keeps the page snappy: when the normalised query becomes unsearchable (cleared, or below
2 characters) the hook's caller hides the suggestions at once instead of waiting.

### 5.3 Search state (`hooks/useStationSearch.ts`)

```ts
type SearchView =
  | { status: 'idle' }                                   // under 2 characters
  | { status: 'loading'; previous: SearchResults | null; slow: boolean }
  | { status: 'success'; results: SearchResults }
  | { status: 'error'; problem: ApiProblem; retry: () => void };

function useStationSearch(rawQuery: string): SearchView & { query: string };
```

How it works:

1. `query = normaliseQuery(rawQuery)`; `debounced = useDebouncedValue(query, 150)`.
2. If `canSearch(debounced)` is false the view is `idle`.
3. The cache key is `debounced.toLowerCase()` (the API ignores case). On a cache hit the view is
   `success` straight away and `useApiRequest` gets a `null` key, so no request is made.
4. Otherwise `useApiRequest(key, signal => searchStations(debounced, signal))` runs it. That hook
   already aborts the previous request when the key changes and ignores cancelled requests, which
   covers Requirements 5.2 and 6.6 without new code.
5. A successful result goes into a 50-entry LRU cache (`lib/lruCache.ts`, a `Map` used in insertion
   order). Errors are never cached.
6. While loading, `previous` is the last results that were shown (kept in a ref), so the list stays
   put (Requirement 5.3). `slow` turns true 400 ms after the request started (Requirement 5.4).
7. While the typed query is ahead of the debounced one, the view still describes the debounced
   query. The component knows the two differ and treats the shown results as stale for Enter
   (section 5.5).

```mermaid
sequenceDiagram
  actor V as Visitor
  participant SS as StationSearch
  participant H as useStationSearch
  participant C as LRU cache
  participant R as useApiRequest
  participant A as River Levels API
  V->>SS: types "wy"
  SS->>H: rawQuery "wy"
  Note over H: debounce 150 ms
  V->>SS: types "e" (timer restarts)
  H->>C: get("wye")
  C-->>H: miss
  H->>R: key "wye"
  R->>A: GET search/stations?q=wye&limit=8
  V->>SS: types " r" (timer restarts)
  H->>C: get("wye r") miss
  H->>R: key "wye r"
  R--xA: abort "wye"
  R->>A: GET ?q=wye%20r&limit=8
  A-->>R: 200 {total 3, results}
  R-->>H: success
  H->>C: set("wye r", results)
  H-->>SS: success
  SS-->>V: 3 suggestions, "3 stations found"
  V->>SS: Backspace x2, then retypes " r"
  H->>C: get("wye r")
  C-->>H: hit, shown at once, no request
```

### 5.4 Highlighting (`lib/highlight.ts`)

`highlightSegments(text, terms)` returns `{ text, match }[]`, marking the start of every word that
starts with a term, using the API's word rules (words are runs of letters and digits, Unicode-aware:
`/[\p{L}\p{N}]+/gu`). The longest matching term wins at each word. `highlightPrefix(reference, terms)`
marks a reference prefix match. `HighlightedText` renders matched segments in `<mark>`.

**Design decision:** the row highlights term matches in every field it shows, not only the
`matched_on` field. `matched_on` names just the best field, but a multi-word query such as
`wye ross` matches in two (river and town), and highlighting only one would look wrong. Every field
`matched_on` can name is shown in the row, so the field the API reported is always highlighted too.
`matched_on` is still mapped and used for one thing: when it is `reference`, the reference gets the
stronger style instead of the quiet one. This refines Requirement 2.7 ("in the field the search API
says matched") to "in every field shown, which always includes that one"; say if you'd rather keep
it strictly to `matched_on`.

### 5.5 Combobox (`components/station-search/StationSearch.tsx`)

Local state: `rawQuery`, `open` (boolean), `activeIndex` (-1 for none), `pendingEnter` (boolean).

Markup (ids from `useId`):

```html
<div class="station-search" role="search">
  <label class="visually-hidden" for="{id}-input">Search stations</label>
  <div class="station-search__field">
    <svg aria-hidden="true">…search icon…</svg>
    <input id="{id}-input" role="combobox" type="text" inputmode="search" enterkeyhint="search"
           autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="100"
           aria-autocomplete="list" aria-expanded="{open && hasOptions}"
           aria-controls="{id}-listbox" aria-activedescendant="{id}-option-{n} or none"
           placeholder="Search by station, river, town or reference">
    <span class="station-search__spinner" hidden={!slow}></span>
    <button type="button" aria-label="Clear search" hidden={!rawQuery}>×</button>
  </div>
  <div class="station-search__panel" hidden={!open}>   <!-- mousedown prevented: focus stays in input -->
    <ul id="{id}-listbox" role="listbox" aria-label="Stations"> <li role="option" id=… aria-selected>…</li> </ul>
    <p class="station-search__status">No stations match "…" · <a href="/map">browse the map</a></p>
    <p class="station-search__more">Showing 8 of 42. Keep typing to narrow it down.</p>
    <div class="station-search__error">Search isn't available right now. <button>Try again</button></div>
  </div>
  <VisuallyHidden aria-live="polite">5 stations found</VisuallyHidden>
</div>
```

Only one of listbox, no-matches, or error shows at a time. The icons are inline SVG (reusing
`STATION_TYPES[type].iconUrl` for the row icon, as the map key does); the search and clear glyphs come
from `react-icons`, which the app already uses.

Events and state changes:

| Event | Result | Req |
| --- | --- | --- |
| Input changes | `rawQuery` set, `open = true`, `activeIndex = -1` | 2.1 |
| Normalised query under 2 chars | panel hidden, no request | 2.2 |
| New results arrive | `activeIndex = -1`; if `pendingEnter`, act as Enter now | 3.3, 3.4 |
| Down / Up, open | move `activeIndex`, wrapping; scroll option into view (`block: 'nearest'`) | 4.2 |
| Down, closed, searchable query | `open = true` | 4.3 |
| Enter, option active | navigate to it | 3.2 |
| Enter, none active, results current, 1 result | navigate to it | 3.3 |
| Enter, none active, results current, 2+ results | `activeIndex = 0` | 3.4 |
| Enter, none active, results stale or loading | `pendingEnter = true`, resolved when results arrive | 3.3, 3.4 |
| Escape, open | `open = false`, query kept | 4.4 |
| Escape, closed | clear query | 4.4 |
| Blur | `open = false`, `pendingEnter = false` | 4.5 |
| Option click / tap | navigate (mousedown is prevented, so the blur doesn't close the list first) | 3.1 |
| Clear button | empty query, close, focus input | 1.6 |
| Try again | `retry()` from the view | 6.4 |

"Results current" means the results' `query` equals the current normalised query, compared without
case. Navigation is `navigate(stationUrl(reference))`, a normal push, so Back returns home (3.5).

**Live region (4.6):** the message is set only when a search settles (success or error), not on
every keystroke: "1 station found", "N stations found", "N stations found, showing 8", "No stations
found", "Search isn't available". It is cleared when the query drops below 2 characters.

**Autofocus (1.4, 1.5):** on mount, focus the input if `window.matchMedia?.('(pointer: fine)').matches`.
jsdom has no `matchMedia`, so the optional call keeps tests from failing; tests stub it.

### 5.6 Home page

```
┌──────────────────────── banner (unchanged) ────────────────────────┐
│                                                                    │
│          Find a river level station                                │
│   Search England's river, groundwater and rainfall stations.       │
│   ┌──────────────────────────────────────────────────────┐         │
│   │ 🔍  Search by station, river, town or reference   ⌫ │         │
│   ├──────────────────────────────────────────────────────┤         │
│   │ ● Ross-on-Wye                              055002   │         │
│   │   River **Wye** · **Ross**-on-Wye                    │         │
│   │ ● …                                                  │         │
│   └──────────────────────────────────────────────────────┘         │
│   Or browse the map                                                │
│   (existing intro paragraph, moved below)                          │
└────────────────────────────────────────────────────────────────────┘
```

`HomePage` adds a `keydown` listener on `document` for `/`: ignored when a modifier key is held or the
event target is an input, textarea, select or content-editable element; otherwise it prevents the
default and focuses the search input (through a ref handle the component exposes). No hint for the
shortcut is shown (Shane, 2026-12-20): with a mouse or trackpad the box already has focus on load,
so `/` only matters after focus has moved away.

### 5.7 Styling

All values come from `src/index.css` variables. Field: 56 px tall (52 px minimum), `--radius-xl`,
`--shadow-lg`, white background; focus ring `0 0 0 3px` in `--primary-blue` at 35% alpha plus a blue
border. Panel: absolutely positioned under the field, same width, joined to it (field's lower
corners square while open), `--shadow-xl`, `max-height: min(60vh, 26rem)`, `overflow-y: auto`, so it
never pushes the page down (7.6). Opening animates `opacity` and a 4 px `translateY` over 150 ms,
switched off under `prefers-reduced-motion: reduce` (7.3, 7.4). Rows: 56 px desktop, at least 44 px
on narrow screens; active row gets a light blue background and a 3 px left accent bar, so it doesn't
rely on colour alone (4.7). `<mark>` is bold text with a pale yellow background that keeps AA
contrast with `--text-primary`. The reference uses `--text-secondary` (`#666`, 5.7:1 on white),
not `--text-light`, which fails AA. Width: `min(100%, 640px)`, full width at 640 px and below (7.5).

## 6. Error handling

| Case | Detected by | Shown |
| --- | --- | --- |
| No response, timeout (10 s), CORS | `classifyError` → `unavailable` | "Search isn't available right now." + Try again |
| `5xx`, including `503` | `unavailable` | Same |
| `422` (client bug: normalising should prevent it) | `invalid` | Same message, Try again still shown (6.3 says no automatic retry, a manual one is harmless) |
| Other `4xx` | `unexpected` | Same |
| Cancelled request | `useApiRequest` drops it | Nothing (6.6) |
| Malformed body | mapper throws → `unexpected` | Same message |

All failures show one message by design: the visitor can't act differently on any of them. The
existing interceptor already logs status and URL only (6.5). Errors appear inside the panel, so the
rest of the page is untouched (6.2).

## 7. Testing strategy

Unit (Vitest, 100% coverage where the gate applies):

- `lib/searchQuery`: trimming, whitespace runs, control characters, the 2-character boundary, terms.
- `lib/highlight`: case, word starts only (`ton` doesn't mark Kingston), punctuation (`St Mary's`,
  `Ross-on-Wye`), several terms, overlapping terms (longest wins), accented letters, reference prefix.
- `lib/lruCache`: get/set, refresh on get, eviction at capacity, capacity 1.
- `lib/routes`: encoding of spaces and slashes.
- `api/mappers.toSearchResults`: field mapping, `river_name` → `riverName`, station type from the
  first measure, empty measures → `other`.
- `api/searchApi`: calls `apiClient.get('search/stations', { params: { q, limit: 8 }, signal })`.

Hooks (`renderHook`, fake timers):

- `useDebouncedValue`: emits after 150 ms of quiet, restarts on change.
- `useStationSearch`: no request under 2 chars; one request after a burst of typing; superseded
  request aborted and its result ignored; cache hit makes no request; previous results kept while
  loading; `slow` only after 400 ms; errors not cached; retry.

Component (Testing Library + `user-event` with `advanceTimers`, `searchStations` mocked with `vi.mock`):

- Typing shows rows with name, river · town, reference, icon and highlights.
- "Showing 8 of 42" note; no-matches message with map link; error message and Try again.
- Down/Up wrap and `aria-activedescendant` follows; Enter on active row navigates; Enter with one
  result navigates; Enter with many highlights the first; Enter before results arrive navigates once
  they do.
- Escape twice; blur closes; clear button; click navigates (checked with a `MemoryRouter` and a
  location probe).
- ARIA attributes, the live region text after results settle.
- `HomePage`: `/` focuses the box, ignored inside other fields and with modifiers; autofocus only
  with `(pointer: fine)`.

Manual check (task list's last step): run against the local API with the full station list, try
the keyboard path, VoiceOver on macOS, a 375 px wide window, and reduced motion.

## 8. Requirement mapping

| Req | Covered in |
| --- | --- |
| 1 Search box | 5.5 markup, 5.6 home page, autofocus |
| 2 Suggestions | 3, 4, 5.3, 5.4, 5.5 |
| 3 Going to the station | 5.5 events table, `lib/routes` |
| 4 Keyboard and screen readers | 5.5 markup, events, live region; 5.6 `/` shortcut; 5.7 contrast |
| 5 Fast and responsive | 5.2 debounce, 5.3 cache, cancel, keep-previous, slow flag; no new deps; home page stays free of map libs |
| 6 No matches and errors | 6 |
| 7 Modern look | 5.6, 5.7 |
| 8 Quality | 2 (files, coverage list), 7 |
| 9 API | 3, 4 |

## 9. Decisions and alternatives

1. **Reuse `useApiRequest` rather than a new fetch hook.** It already gives cancel-on-change and
   newest-wins; the search hook wraps it with debounce and cache.
2. **Cache keyed by the normalised, lower-cased query, results only.** Matches how the API treats
   case and whitespace; errors aren't cached so Try again always goes to the network.
3. **Client-side search over the station list was rejected.** The list endpoint lacks river and
   town, and the browser would download every station to search them; the API's in-memory index is
   faster and keeps matching rules in one place.
4. **No combobox library** (Downshift, React Aria). The pattern is small enough to write and test,
   and Requirement 5.7 rules out new dependencies.
5. **Pending Enter.** Typing fast and pressing Enter before results arrive still lands on the right
   station instead of doing nothing or acting on stale results.

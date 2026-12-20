# Station search: tasks (client)

Implementation plan for [design.md](design.md). Tasks marked `*` are optional (tests and checks that
can be dropped if time is short), except where a note says the coverage gate needs them. Run
`npm run check` after each group. Work on `feature/station-search`; commit only when Shane says so.

## Group A: Pure modules (Req 2, 3, 5, 8)

1. [x] Add `lib/searchQuery.ts`: `MIN_QUERY_LENGTH = 2`, `MAX_QUERY_LENGTH = 100`, `normaliseQuery`
   (tabs and newlines to spaces, strip other control characters, collapse whitespace, trim),
   `canSearch` (2+ characters and at least one letter or digit), `queryTerms`. *Req 2.1, 2.2;
   design 5.1*
2. [x] Add `lib/highlight.ts`: `highlightSegments(text, terms)` (Unicode word starts, longest term
   wins) and `highlightPrefix(text, terms)`. *Req 2.7; design 5.4*
3. [x] Add `lib/lruCache.ts`: `createLruCache<V>(capacity)` with `get` (refreshes recency) and `set`
   (evicts the oldest). *Req 5.5; design 5.3*
4. [x] Add `lib/routes.ts` with `stationUrl(reference)`, and switch the map popup's link in
   `StationMap.tsx` to it. *Req 3.1*
5. [x] `*` Tests: `lib/searchQuery.test.ts`, `lib/highlight.test.ts`, `lib/lruCache.test.ts`,
   `lib/routes.test.ts`. Needed for `npm run check`: `src/lib/**` has a 100% coverage gate.
   *Req 8.3.* Depends on: 1, 2, 3, 4.

## Group B: API layer (Req 8, 9)

6. [x] Add `types/search.ts`: `MatchedField`, `StationSuggestion`, `SearchResults`. *Req 9.5;
   design 4*
7. [x] Add the raw `ApiSearchResult` and `ApiSearchResponse` types and `toSearchResults` to
   `api/mappers.ts` (station type via `stationTypeOf(measures[0]?.parameter)`, `river_name` to
   `riverName`, `location` dropped). *Req 9.5, 9.6.* Depends on: 6.
8. [x] Add `api/searchApi.ts`: `SEARCH_LIMIT = 8` and `searchStations(query, signal)` calling
   `apiClient.get('search/stations', { params: { q, limit }, signal })`. Add the file to the 100%
   coverage list in `vite.config.ts`. *Req 8.2, 9.1.* Depends on: 7.
9. [x] `*` Tests: `toSearchResults` cases in `api/mappers.test.ts` and a `searchApi.test.ts`, plus a
   search response fixture in `test/fixtures.ts`. Needed for the coverage gate on `mappers.ts` and
   `searchApi.ts`. *Req 8.3.* Depends on: 7, 8.

## Group C: Hooks (Req 5, 6)

10. [x] Add `hooks/useDebouncedValue.ts` (value settles after `delayMs` of quiet; timer cleared on
    change and unmount). *Req 5.1*
11. [x] Add `hooks/useStationSearch.ts`: normalise, debounce 150 ms, cache lookup (50 entries,
    lower-cased key), `useApiRequest` with a `null` key on a cache hit or an unsearchable query, cache
    successful results only, keep previous results while loading, `slow` after 400 ms, expose
    `retry`. *Req 2.1, 2.2, 5.1 to 5.5, 6.4, 6.6; design 5.3.* Depends on: 1, 3, 8, 10.
12. [x] `*` Tests: `useDebouncedValue.test.ts` and `useStationSearch.test.ts` with fake timers and
    `searchStations` mocked: no request under 2 characters, one request per burst, superseded
    request ignored, cache hit makes no request, previous results kept, `slow` at 400 ms, errors not
    cached, retry. *Req 5, 6.* Depends on: 10, 11.

## Group D: Search component (Req 1 to 4, 6, 7)

13. [x] Add `components/common/VisuallyHidden.tsx` and its CSS (screen-reader-only text). *Req 4.6*
14. [x] Add `components/station-search/HighlightedText.tsx` (segments rendered with `<mark>`) and
    `SuggestionRow.tsx` (type icon from `STATION_TYPES`, highlighted name, "river · town" line,
    reference, stronger reference style when `matchedOn` is `reference`). *Req 2.4 to 2.7.*
    Depends on: 2, 6.
15. [x] Add `components/station-search/StationSearch.tsx`: the combobox markup and ARIA attributes,
    the input attributes (`maxLength`, `inputMode`, `enterKeyHint`, autocomplete off), search icon,
    clear button, spinner, and the panel with listbox, more-results note, no-matches message with
    map link, and error message with Try again. *Req 1.2, 1.3, 1.6, 2.3, 2.8, 4.1, 6.1 to 6.4;
    design 5.5.* Depends on: 11, 13, 14.
16. [x] Add the keyboard and pointer behaviour from design 5.5's events table: Up/Down with wrapping
    and scroll into view, Enter (active, one result, many results, pending), Escape twice, blur,
    mousedown kept from stealing focus, click to navigate with `stationUrl`. *Req 3.1 to 3.5,
    4.2 to 4.5.* Depends on: 4, 15.
17. [x] Add the live region messages set when a search settles, and autofocus with
    `(pointer: fine)`. Expose a `focus()` handle (`forwardRef` + `useImperativeHandle`) for the
    home page. *Req 1.4, 1.5, 4.6.* Depends on: 15.
18. [x] Add `StationSearch.css`: field, focus ring, attached panel with shadow and internal scroll,
    150 ms open animation off under reduced motion, row sizes (44 px minimum on narrow screens),
    active-row background and accent bar, `<mark>` style, AA-contrast reference colour, full width at
    640 px and below. *Req 4.7, 7.1 to 7.6; design 5.7.* Depends on: 15.
19. [x] `*` Tests: `StationSearch.test.tsx` with `user-event` (`advanceTimers`) and `searchStations`
    mocked, inside a `MemoryRouter` with a location probe: rows and highlights, more-results note,
    no matches, error and Try again, every row of the events table, ARIA attributes and
    `aria-activedescendant`, live region text, autofocus with and without `(pointer: fine)`.
    *Req 1 to 4, 6.* Depends on: 16, 17.

## Group E: Home page and docs (Req 1, 4, 7, 8)

20. [x] Rework `HomePage` around the search: heading "Find a river level station", one line of
    supporting text, `StationSearch`, the line "Or browse the map" (no `/` hint, Shane
    2026-12-20), then the existing intro text. Update `HomePage.css`. *Req 1.1, 1.7, 7.7; design
    5.6.*
    Depends on: 17, 18.
21. [x] Add the `/` shortcut on `document` in `HomePage`, ignoring modifier keys and editable
    targets, and removing the listener on unmount. *Req 4.8.* Depends on: 20.
22. [x] `*` Tests: `HomePage.test.tsx`: the search box and map link render; `/` focuses the box,
    and is ignored inside another field and with a modifier. *Req 1, 4.8.* Depends on: 21.
23. [x] Mention the search in the README's feature list and in the About page's description, and
    update `AboutPage.test.tsx` if it checks that text. *Req 8.5*

## Group F: Finish

24. [x] Run `npm run check` in the cloud copy (lint, types, tests with coverage, build), then copy the
    changed files to Shane's Mac. *Req 8.1.* Depends on: 1 to 23.
25. [x] `*` Check the build output: the home page's chunk doesn't include MapLibre or deck.gl.
    *Req 5.8.* Depends on: 24.
26. [x] `*` Headless browser smoke test in the cloud with a stub search API: type a query, see
    suggestions, press Down and Enter, land on `/station?ref=…`. *Req 2, 3, 4.* Depends on: 24.
27. [x] Shane checks the app in his browser (`npm run dev` against the API with search in place):
    typing speed and feel, highlights, keyboard path, `/`, no matches, API stopped (error and Try
    again), a 375 px wide window, reduced motion, and VoiceOver if he wants. *All.* Depends on: 24
    and the API's search endpoint.
28. [x] Commit on `feature/station-search` as one commit, docs included, when Shane says so. Don't
    push unless asked. Depends on: 27.

## Dependencies on the API feature

Tasks 1 to 26 need nothing from the API: they test against a mocked `searchStations` and a stub
server. Task 27 needs the API's `GET /api/v1/search/stations` running locally. If the API's approved
contract differs from design section 3, tasks 6 to 9 change first.

## Requirement coverage

| Req | Tasks |
| --- | ----- |
| 1 Search box | 15, 17, 19, 20, 22 |
| 2 Suggestions | 1, 2, 5, 11, 14, 15, 19, 26 |
| 3 Going to the station | 4, 16, 19, 26 |
| 4 Keyboard and screen readers | 13, 15, 16, 17, 18, 19, 21, 22, 26 |
| 5 Fast and responsive | 1, 3, 10, 11, 12, 25 |
| 6 No matches and errors | 11, 12, 15, 19 |
| 7 Modern look | 18, 20, 27 |
| 8 Quality | 5, 8, 9, 23, 24 |
| 9 API | 6, 7, 8, 9 |

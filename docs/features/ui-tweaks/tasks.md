# UI tweaks: tasks

Implementation plan for [design.md](design.md). Tasks marked `*` are optional (tests and checks that can be dropped if time is short). Run `npm run check` after each group.

## Group A: EA readings (Req 1, 2)

1. [x] Change the recent graph to 48 hours: `HOURS = 48` with `subHours` in `CurrentReadingsGraph`, the empty message, the `StationPage` heading, the About text and the README. *Req 1.1, 1.3*
2. [x] Set `RECENT_READINGS_LIMIT = 600` in `api/floodApi.ts` and update its comment. *Req 1.2.* Depends on: none.
3. [x] Raise the `eaClient` timeout to 20 s in `api/client.ts`, leaving `apiClient` at 10 s. *Req 2.1*
4. [x] Add `api/retry.ts` with `isRetryable` and `withRetry`, and add it to the 100% coverage list in `vite.config.ts`. *Req 2.2, 2.4*
5. [x] Wrap the EA call in `getRecentReadings` with `withRetry`. *Req 2.2, 2.3, 2.5.* Depends on: 4.
6. [x] `*` Tests: `api/retry.test.ts` (every retryable and non-retryable case, one retry only), the floodApi limit and retry test in `stationApi.test.ts`, and the 48-hour assertions in `CurrentReadingsGraph.test.tsx`. *Req 1, 2.* Depends on: 1, 2, 4, 5.

## Group B: Popup (Req 3)

7. [x] Add `hooks/useHoverPopup.ts` (`POPUP_GRACE_MS = 400`, `item`, `hover`, `popupHandlers`, timer cleared on unmount). *Req 3.1 to 3.5*
8. [x] Use it in `StationMap`: `hover` from `onHover`, `popupHandlers` on `.station-popup`, and `offset={8}` and `closeOnClick={false}` on `Popup`. *Req 3.* Depends on: 7.
9. [x] `*` Tests: `hooks/useHoverPopup.test.ts` with fake timers. *Req 3.* Depends on: 7.

## Group C: Shared pure modules (Req 4, 5, 6)

10. [x] Add `lib/stationTypes.ts`: `StationType`, `stationTypeOf`, and `STATION_TYPES` with a label, a colour and an SVG data URL per type. *Req 4.1, 4.2, 4.5*
11. [x] Add `lib/mapView.ts`: `MAP_STYLE_URL`, `STATION_ZOOM` and `mapLinkFor`. *Req 5.3*
12. [x] Add `lib/units.ts` with `unitInfo`, then change `lib/axis.ts` `valueAxisTitle` to use it for datum units and symbols. *Req 6.1 to 6.4*
13. [x] `*` Tests: `lib/stationTypes.test.ts`, `lib/mapView.test.ts`, `lib/units.test.ts`, and updates to `lib/axis.test.ts` (100% coverage is enforced for `lib/**`, so these are needed for `npm run check` to pass). *Req 4, 5, 6.* Depends on: 10, 11, 12.

## Group D: Station map icons and key (Req 4)

14. [x] Replace the `GeoJsonLayer` in `StationMap` with an `IconLayer` over `toPoints(stations)`, using `STATION_TYPES` icons, `sizeUnits: 'meters'`, `getSize: 1500`, `sizeMinPixels: 12` and `sizeMaxPixels: 28`. Use `MAP_STYLE_URL` and `STATION_ZOOM` from `lib/mapView.ts`. *Req 4.1, 4.3, 4.6.* Depends on: 8, 10, 11.
15. [x] Add `StationMapKey` (bottom-left list of icon and label), with its CSS, and render it in `StationMap`. *Req 4.4.* Depends on: 10.
16. [x] `*` Tests: `StationMapKey.test.tsx` (four rows, in order, with labels). *Req 4.4.* Depends on: 15.

## Group E: Location map (Req 5)

17. [x] Add `components/location-map/LocationMap.tsx` and its CSS: a non-interactive `Map` at zoom 11, a `Marker` with the station type's icon, a compact attribution, and an overlay `Link` to `mapLinkFor` with an aria-label and a "Show on the full map" caption. *Req 5.1 to 5.4.* Depends on: 10, 11.
18. [x] Lazy-load it in `StationPage` inside the details panel, only when `details.location` is set. *Req 5.1, 5.6, 5.7.* Depends on: 17.
19. [x] Remove the "Show on map" link from `StationDetails`, keeping the coordinates. *Req 5.5*
20. [x] `*` Tests: `LocationMap.test.tsx` with the map library mocked (href and accessible name); `StationPage.test.tsx` shown with a location and absent without; `StationDetails.test.tsx` has no link. *Req 5.* Depends on: 17, 18, 19.
21. [x] `*` Check the build output: MapLibre isn't in the main `index-*.js` chunk. *Req 5.7.* Depends on: 18.

## Group F: Units in the UI (Req 6)

22. [x] Add `components/common/UnitNote.tsx` (and a `.graph-note` style), and render it under both graphs. *Req 6.1, 6.2.* Depends on: 12.
23. [x] Use `unitInfo` for the typical range in `StationDetails` ("0.1 m to 1.2 m"). *Req 6.5.* Depends on: 12.
24. [x] `*` Tests: the axis title and note for mASD and mAOD in both graph tests, and the typical range for mASD in `StationDetails.test.tsx`. *Req 6.* Depends on: 22, 23.

## Group G: About page (Req 7)

25. [x] Add the "Tech stack" and "Built with Claude Code" sections to `AboutPage`, with styles for the list, using the wording in design.md. *Req 7.1 to 7.3*
26. [x] `*` Tests: `AboutPage.test.tsx` (both headings, the Claude Code link, and no `github.com`). *Req 7.* Depends on: 25.

## Group H: Finish

27. [x] Update the README's feature list for the location map, icons and key, and the EA retry. Run `npm run check` in the cloud copy, then copy the changed files to Shane's Mac. *All.* Depends on: 1 to 26.
28. [x] `*` Headless browser smoke test in the cloud with a stub API: the station page renders the location map container, and the map page renders the key. *Req 4, 5.* Depends on: 27.
29. [x] Shane checks the app in his browser (`npm run dev` against the API): the popup can be reached at zooms 6, 9 and 12, the icons and key, the location map and its click, an mASD station, an mAOD station, and the About page. *All.* Depends on: 27.
30. [x] Commit on `feature/ui-tweaks` as one commit when Shane says so. Don't push unless asked. Depends on: 29.

## Requirement coverage

| Req | Tasks |
| --- | ----- |
| 1 | 1, 2, 6 |
| 2 | 3, 4, 5, 6 |
| 3 | 7, 8, 9 |
| 4 | 10, 13, 14, 15, 16, 28 |
| 5 | 11, 13, 17, 18, 19, 20, 21, 28 |
| 6 | 12, 13, 22, 23, 24 |
| 7 | 25, 26 |

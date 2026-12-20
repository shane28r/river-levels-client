# Station search: requirements (client)

A search box on the home page that finds monitoring stations as the visitor types and opens the
chosen station's page. This is the client half of the feature. The River Levels API gets a matching
search endpoint as its own feature; the API this client needs is stated in Requirement 9 as
assumptions, to be agreed with the API's requirements before either design is approved.

## Glossary

- **Search box**: the new text field on the home page.
- **Suggestions**: the list of matching stations shown under the search box while the visitor types.
- **Suggestion**: one entry in that list, which stands for exactly one station.
- **Query**: the text in the search box, with leading and trailing spaces removed.
- **Search API**: the River Levels API's new station search endpoint (Requirement 9).
- **Station page**: the existing page at `/station?ref=<reference>`.
- **Station type**: the `parameter` of the station's first measure, as the map and its key already
  use it (River level, Flow, Rainfall, Other).

## Which fields to search

The API's stations come from the Environment Agency and carry these text fields. The proposal is to
search the first four.

| Field | Example | Search it? | Why |
| --- | --- | --- | --- |
| Station name (`label`) | "Kingston", "Teddington Lock" | Yes | What most people know a station by. |
| River name (`river_name`) | "River Thames" | Yes | People often think "the Wye at ...". |
| Town (`town`) | "Hereford" | Yes | Finds stations near a place without the map. |
| Station reference (`reference`) | "3400TH", "E2043" | Yes, whole or starting part | Lets people who know the EA's ids jump straight there. |
| EA area / region | "Thames", "Midlands" | No | Too broad: one word matches hundreds of stations and crowds out better matches. |
| Measure ids, units, qualifiers | "level-stage-i-15_min-m" | No | Not something a visitor types. |

Searching by postcode or place name with distance ("stations near Oxford") needs geocoding and is
left out (see Out of scope).

## Requirement 1: Search box on the home page

**User story:** As a visitor, I want a search box on the home page, so that I can find a station
without hunting for it on the map.

1. The home page SHALL show the search box near the top of the page, above the existing
   introduction text, and it SHALL be the most prominent element on the page.
2. The search box SHALL show placeholder text that says what can be searched, such as
   "Search by station, river, town or reference".
3. The search box SHALL have an accessible name, a search icon, and a clear button that appears
   only while the box has text.
4. WHEN the home page loads on a device with a fine pointer (mouse or trackpad) THEN the search box
   SHALL take focus, so that the visitor can start typing straight away.
5. WHEN the home page loads on a touch device THEN the search box SHALL NOT take focus by itself,
   so that the on-screen keyboard does not open unasked.
6. WHEN the visitor presses the clear button THEN the client SHALL empty the search box, hide the
   suggestions and return focus to the search box.
7. The home page SHALL keep the existing link to the map, so that browsing by map stays available.

## Requirement 2: Suggestions as you type

**User story:** As a visitor, I want matching stations listed as I type, so that I can pick one
after a few letters instead of typing the whole name.

1. WHEN the query has at least 2 characters THEN the client SHALL ask the search API for matching
   stations and show them as suggestions.
2. WHEN the query has fewer than 2 characters THEN the client SHALL NOT call the search API and
   SHALL hide the suggestions.
3. The client SHALL show at most 8 suggestions, in the order the search API returns them.
4. Each suggestion SHALL show the station name, and below it the river and town where the station
   has them (for example "River Thames · Kingston upon Thames").
5. Each suggestion SHALL show its station type as the same icon and colour the map key uses.
6. Each suggestion SHALL show the station reference in a quieter style, so that two stations with
   the same name can be told apart.
7. Each suggestion SHALL highlight the word starts that match the query in every field it shows,
   which always includes the field the search API says matched (design 5.4).
8. WHEN the search API says more stations match than are shown THEN the suggestions SHALL end with a
   short note such as "Showing 8 of 42. Keep typing to narrow it down."
9. Matching SHALL ignore letter case and SHALL match the start of words, so that "thame",
   "Thame" and "THAME" all suggest stations on the River Thames, and "kingston thames" narrows to
   stations matching both words (the search API does the matching; see Requirement 9).

## Requirement 3: Going to the station

**User story:** As a visitor, I want choosing a suggestion to open that station's page, so that I
see its readings at once.

1. WHEN the visitor clicks or taps a suggestion THEN the client SHALL go to that station's page
   (`/station?ref=<reference>`, the reference percent-encoded as the map's link does).
2. WHEN the visitor presses Enter while a suggestion is highlighted THEN the client SHALL go to that
   suggestion's station page.
3. WHEN the visitor presses Enter with no suggestion highlighted and the suggestions hold exactly
   one station THEN the client SHALL go to that station's page.
4. WHEN the visitor presses Enter with no suggestion highlighted and the suggestions hold more than
   one station THEN the client SHALL highlight the first suggestion and SHALL NOT leave the page.
5. WHEN the visitor goes to a station page from the search THEN the browser's Back button SHALL
   return to the home page.

## Requirement 4: Keyboard and screen reader use

**User story:** As a visitor who uses a keyboard or a screen reader, I want the search to work
without a mouse, so that I can find stations as easily as anyone else.

1. The search box and suggestions SHALL follow the WAI-ARIA combobox pattern with a list box
   popup (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`,
   `role="listbox"` and `role="option"`), keeping focus in the search box throughout.
2. WHEN the suggestions are open and the visitor presses Down or Up THEN the client SHALL move the
   highlight to the next or previous suggestion, wrapping at either end.
3. WHEN the suggestions are closed, the query has at least 2 characters and the visitor presses
   Down THEN the client SHALL open the suggestions.
4. WHEN the visitor presses Escape with the suggestions open THEN the client SHALL close them and
   keep the query. WHEN the visitor presses Escape with them closed THEN the client SHALL empty the
   search box.
5. WHEN the visitor moves focus away from the search box (Tab, or a click elsewhere) THEN the client
   SHALL close the suggestions.
6. WHEN the suggestions change THEN the client SHALL announce the number of results through a
   polite live region (for example "5 stations found", "No stations found").
7. The highlighted suggestion SHALL be visible without colour alone (for example a background and
   a left accent), and every text colour SHALL meet WCAG 2.2 AA contrast.
8. WHEN the visitor presses `/` anywhere on the home page outside a text field THEN the search box
   SHALL take focus.

## Requirement 5: Fast and responsive

**User story:** As a visitor, I want suggestions to appear almost as quickly as I type and never
show stale results, so that the search feels instant.

1. The client SHALL wait until the visitor has paused typing for 150 ms before calling the search
   API, so that it does not send a request for every key press.
2. WHEN a new search starts while an earlier one is still in flight THEN the client SHALL cancel the
   earlier request, and SHALL only ever show suggestions for the current query.
3. WHILE a search is in flight THE client SHALL keep showing the previous suggestions, if any, so
   that the list does not flicker.
4. IF a search is still in flight 400 ms after it started THEN the client SHALL show a small
   loading indicator in the search box.
5. The client SHALL remember the results of the 50 most recent queries for the life of the page, so
   that deleting characters back to an earlier query shows its suggestions at once, with no request.
6. WHEN the search API answers within 100 ms (as it should locally; see Requirement 9) THEN
   suggestions SHALL appear within 300 ms of the visitor's last key press.
7. The search SHALL NOT add a new runtime dependency to the client; it SHALL be built with React and
   the existing axios client.
8. The home page SHALL NOT load the map libraries, so that the search box is ready without waiting
   for them.

## Requirement 6: No matches and errors

**User story:** As a visitor, I want to be told clearly when nothing matches or the search is not
working, so that I know what to do next.

1. WHEN the search API finds no stations for the query THEN the suggestions SHALL show "No stations
   match "<query>"" and a link to browse the map instead.
2. IF the search API cannot be reached, times out, or answers with a 5xx status THEN the
   suggestions SHALL show a short message ("Search isn't available right now") with a Try again
   button, and the rest of the home page SHALL keep working.
3. IF the search API answers with a 4xx status THEN the client SHALL show the same message as in
   6.2 and SHALL NOT retry by itself.
4. WHEN the visitor presses Try again or changes the query THEN the client SHALL search again.
5. The client SHALL use the River Levels API's existing 10-second timeout and the existing error
   classification in `src/api/errors.ts`; response bodies SHALL stay out of the console, as now.
6. A cancelled search (Requirement 5.2) SHALL NOT show an error.

## Requirement 7: A modern look

**User story:** As a visitor, I want the search to look polished and current, so that the site
feels well made and is pleasant to use.

1. The search box SHALL be a large, rounded field (at least 52 px tall on desktop) with a soft
   shadow, using the app's existing colour, spacing, radius and shadow variables from
   `src/index.css`.
2. WHEN the search box has focus THEN it SHALL show a clear focus ring in the app's primary blue.
3. The suggestions SHALL open as a panel attached to the search box, with the same width, rounded
   lower corners and an elevated shadow, and SHALL appear with a short fade or slide (about 150 ms).
4. WHEN the visitor's system asks for reduced motion THEN the client SHALL show the suggestions
   without animation.
5. On screens 640 px wide or narrower the search box SHALL fill the width of the page, and every
   suggestion SHALL be at least 44 px tall so that it is easy to tap.
6. The suggestions panel SHALL scroll inside itself if it would run past the bottom of the screen,
   and SHALL NOT push the page content down.
7. The home page's hero section SHALL be reworked around the search box (heading, one line of
   supporting text, the search box, then the map link), keeping the existing banner.

## Requirement 8: Quality

**User story:** As the maintainer, I want the search held to the same checks as the rest of the
client, so that it stays reliable.

1. `npm run check` SHALL pass, with no new lint exceptions.
2. axios SHALL only be imported in `src/api/`, as the existing lint rule requires; the search call
   SHALL live in `src/api/` and its raw response SHALL be mapped to the app's own types there.
3. Any new pure module (for example query normalising, match highlighting or the result cache)
   SHALL have 100% test coverage, as the existing coverage gate requires for `src/lib/`.
4. Component tests SHALL cover typing, debouncing, keyboard navigation, choosing a suggestion, no
   matches, errors and cancelled requests, using a faked search API.
5. The README SHALL describe the search box, and the About page's feature list SHALL mention it.

## Requirement 9: Search API the client needs (assumptions to agree)

**User story:** As the client, I want a small, fast search endpoint that returns ready-to-show
suggestions, so that the browser never has to download every station to search them.

These match the API feature's approved contract (`river-levels-api`
`docs/features/station-search/`, approved 2026-12-20). That feature's docs are the source of truth.

1. The search API SHALL be `GET /api/v1/search/stations?q=<query>&limit=<n>`, under the client's
   existing `VITE_API_URL` base. The client SHALL send `limit=8`.
2. The search API SHALL answer a `q` shorter than 2 characters with a 422 problem response like the
   API's other endpoints. The client never sends one (Requirement 2.2).
3. The search API SHALL match case-insensitively on the start of any word in the station name,
   river name or town, and on the start of the station reference. A query of several words SHALL
   narrow the results (every word must match). There is no typo tolerance.
4. The search API SHALL return results best match first, and the client SHALL keep that order.
5. Each result SHALL carry the station's `reference`, `label`, `river_name`, `town`, `location`
   (or `null`), `measures` in the short form (`id`, `parameter`, `qualifier`, same order as the
   station list), and `matched_on`, naming the one field the query matched (`reference`, `label`,
   `town` or `river_name`) so that the client can highlight it (Requirement 2.7). The client SHALL
   pick the icon from `measures[0].parameter` with the existing `stationTypeOf`; no measures means
   Other.
6. The response SHALL include `query`, `limit`, `results` and `total`, the number of matching
   stations before `limit` is applied, so that the client can show "Showing 8 of 42"
   (Requirement 2.8).
7. The search API SHALL answer an empty result list with `200`, not a 404, when nothing matches.
8. The search API SHALL answer within 50 ms on the local stack, its own target; the client's
   timing in Requirement 5.6 assumes no more than 100 ms.
9. The search API SHALL send an ETag. The client SHALL let the browser handle it and SHALL NOT add
   its own conditional requests; its in-page cache (Requirement 5.5) sits in front of it.
10. The search API SHALL allow the client's origin through CORS, as the other endpoints do.
11. The search API SHALL return stations with or without a location, since the station page
    works for both.

## Out of scope

- Search in the banner on every page (could follow later using the same component).
- Searching by postcode, place name with distance, or "near me" location.
- Typo tolerance (fuzzy matching such as "Tames" finding "Thames").
- Recent searches or favourites kept between visits.
- Filtering suggestions by station type.
- Changing the map page or the station page.

## Open questions for Shane

1. Are the four searched fields right (name, river, town, reference), with EA area and region left
   out?
2. Is 2 characters the right minimum, and 8 the right number of suggestions?
3. Should the search box also go in the banner on every page now, or stay home-page only for this
   feature (as written)?
4. The API draft has no typo tolerance. Happy to leave that for later?

# UI tweaks: requirements

Seven small changes to the River Levels client, delivered together on `feature/ui-tweaks`.

## Glossary

- **EA**: the Environment Agency's real-time flood-monitoring API, called straight from the browser.
- **Recent graph**: the station page's line graph of recent readings from the EA.
- **Daily graph**: the station page's graph of daily maxima from the River Levels API.
- **Station map**: the full-page map at `/map`.
- **Location map**: the new small map on the station page.
- **Station type**: the `parameter` of the station's first measure (`level`, `flow`, `rainfall`, or something else), which the station map already uses to colour stations.
- **Datum unit**: an EA unit measured from a reference height: `mASD` (metres above stage datum, the gauge's own zero) or `mAOD` (metres above Ordnance Datum, roughly mean sea level).

## Requirement 1: Recent graph covers 48 hours

**User story:** As a visitor, I want the recent graph to show the last 48 hours, so that it loads quickly and shows what is happening now.

1. WHEN the station page shows the recent graph THEN the client SHALL ask the EA for the selected measure's readings since 48 hours before now.
2. The client SHALL ask the EA for no more readings than 48 hours at one reading every five minutes needs, plus a margin, and never more than the EA's limit of 10,000.
3. The recent graph's heading, its no-readings message, the About page and the README SHALL say "48 hours" wherever they now say "seven days".

## Requirement 2: Patience and one retry with the EA

**User story:** As a visitor, I want a slow EA response to be waited for and a failed one retried once, so that I see the graph instead of an error when the EA is briefly slow.

1. The client SHALL wait up to 20 seconds for an EA response before treating it as timed out. The River Levels API's 10-second timeout SHALL stay as it is.
2. IF an EA request times out, fails without a response, or gets a 5xx status THEN the client SHALL send it once more, without the visitor doing anything.
3. IF the second attempt fails THEN the client SHALL show the existing EA error message with its Try again button.
4. IF an EA request gets a 4xx status, or is cancelled because the visitor moved on, THEN the client SHALL NOT retry it.
5. WHILE the client is retrying THE recent graph SHALL keep showing its loading spinner.

## Requirement 3: Station map popup can be reached

**User story:** As a visitor, I want the hover popup to stay open while I move onto it, so that I can click the link to the station at any zoom level.

1. WHEN the pointer moves onto a station THEN the station map SHALL show that station's popup at once.
2. WHEN the pointer leaves a station THEN the popup SHALL stay open for a short grace period (about 0.4 seconds) before it closes.
3. WHILE the pointer is over the popup THE popup SHALL stay open.
4. WHEN the pointer leaves the popup and is not over a station THEN the popup SHALL close after the same grace period.
5. WHEN the pointer moves onto a different station THEN the popup SHALL switch to that station at once.
6. The popup SHALL sit slightly apart from its station, so that it never covers the point it belongs to.

## Requirement 4: An icon for each station type

**User story:** As a visitor, I want each station drawn as a small icon that shows what it measures, so that the map is easier to read than plain dots.

1. The station map SHALL draw each station as an icon chosen by its station type: one for `level`, one for `flow`, one for `rainfall`, and a plain one for anything else.
2. Each icon SHALL keep its station type's colour family from today's map (level red, flow green, rainfall blue, other grey), so that the map still reads the same way.
3. The icons SHALL stay readable at the UK-wide view and SHALL NOT grow past a fixed size when zoomed in.
4. The station map SHALL show a small key in a corner that shows each icon with its name (River level, Flow, Rainfall, Other), without covering the map's controls.
5. The icons SHALL be drawn in the app's own code (SVG), with no image downloads from other sites and no new dependency.
6. Hovering an icon SHALL behave as hovering a dot does now (Requirement 3).

## Requirement 5: Location map on the station page

**User story:** As a visitor, I want a small map of where the station is on its page, so that I can see its location without leaving the page.

1. WHEN a station has a location THEN the station page SHALL show a small map centred on it, with a marker at the station.
2. The location map SHALL NOT pan, zoom or rotate.
3. WHEN the visitor clicks the location map, or focuses it and presses Enter, THEN the client SHALL open the station map centred on the station, as "Show on map" does now.
4. The location map SHALL say what clicking does (for example "Show on the full map"), for pointer and screen reader users.
5. The details table SHALL keep the location's coordinates but SHALL no longer have the "Show on map" link.
6. IF a station has no location THEN the station page SHALL show no location map and no empty space for one.
7. The map library SHALL still load only when a map is shown, so that pages without maps stay as small as they are.

## Requirement 6: Units in plain English

**User story:** As a visitor, I want the graphs to label values in words I understand, so that I don't need to know what "mASD" means.

1. WHEN a measure's unit is `mASD` THEN the graphs SHALL label its values "River level (m)" and SHALL show a one-line note that it is measured from the gauge's own zero point, not from sea level or the riverbed.
2. WHEN a measure's unit is `mAOD` THEN the graphs SHALL label its values "River level above sea level (m)" and SHALL show a one-line note that this is above Ordnance Datum, roughly mean sea level.
3. Other units the EA uses (`m`, `mm`, `m3/s`, `l/s`) SHALL be shown in their usual written form (for example m³/s).
4. IF a unit is not known to the client THEN the graphs SHALL show it as the EA gives it, as now.
5. The details table's typical range SHALL use the same plain unit as the graphs (for example "0.1 m to 1.2 m" for mASD).

## Requirement 7: About page tech stack and AI use

**User story:** As a visitor, I want to know how the app is built, including the use of AI, so that I can judge the project.

1. The About page SHALL have a "Tech stack" section that names the client's main parts (Vite, React 18, TypeScript, React Router, MapLibre, deck.gl, Google Charts, Vitest, ESLint and Prettier) and the River Levels API's (Python, FastAPI, PostgreSQL).
2. The About page SHALL have a "Built with Claude Code" section that says openly that the client and the API were built with Claude Code, Anthropic's AI coding tool, and links to it.
3. The About page SHALL NOT mention any employer or personal contact details.

## Out of scope

- Clustering stations on the station map.
- Changing the daily graph's 12-month window.
- Any change to the River Levels API.

## Decisions

- The About page is open that the project was built with Claude Code (Shane, 2026-12-18).
- The station map gets an icon key (Shane, 2026-12-18).
- The About page does not link to the GitHub repositories (Shane, 2026-12-18).
- These docs are committed with the branch (Shane, 2026-12-18).
- An mASD reading is shown as the river level, without "height above gauge zero" wording, because that is how people read it (Shane, 2026-12-18).

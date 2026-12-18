/** What a station measures first, which decides its icon on the maps. */
export type StationType = 'level' | 'flow' | 'rainfall' | 'other';

export interface StationTypeStyle {
  /** The name shown in the map key. */
  label: string;
  colour: string;
  /** A `data:image/svg+xml` URL, so icons need no files or downloads. */
  iconUrl: string;
}

/** The station type for a measure parameter such as `level`; anything unknown is `other`. */
export const stationTypeOf = (parameter: string | undefined): StationType => {
  switch (parameter?.toLowerCase()) {
    case 'level':
      return 'level';
    case 'flow':
      return 'flow';
    case 'rainfall':
      return 'rainfall';
    default:
      return 'other';
  }
};

// White glyphs drawn on a 32 × 32 grid.
const GLYPHS: Record<StationType, string> = {
  // Two wave lines.
  level:
    '<path d="M9 13.5q3.5-3 7 0t7 0M9 19.5q3.5-3 7 0t7 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
  // An arrow pointing right.
  flow: '<path d="M9 16h13M17.5 11l5 5-5 5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  // A raindrop.
  rainfall:
    '<path d="M16 8.5c-2.8 4-5.5 7.3-5.5 10.2a5.5 5.5 0 0 0 11 0c0-2.9-2.7-6.2-5.5-10.2z" fill="#fff"/>',
  // A small dot.
  other: '<circle cx="16" cy="16" r="4" fill="#fff"/>',
};

/** A coloured disc with a white outline and glyph, drawn at 64 px so it stays sharp. */
const iconUrl = (type: StationType, colour: string): string => {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32">' +
    `<circle cx="16" cy="16" r="14" fill="${colour}" stroke="#fff" stroke-width="2"/>` +
    GLYPHS[type] +
    '</svg>';
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const style = (type: StationType, label: string, colour: string): StationTypeStyle => ({
  label,
  colour,
  iconUrl: iconUrl(type, colour),
});

/** Each station type's look, in the order the map key lists them. */
export const STATION_TYPES: Record<StationType, StationTypeStyle> = {
  level: style('level', 'River level', '#d32f2f'),
  flow: style('flow', 'Flow', '#2e7d32'),
  rainfall: style('rainfall', 'Rainfall', '#1565c0'),
  other: style('other', 'Other', '#757575'),
};

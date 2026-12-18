import { STATION_TYPES, stationTypeOf, type StationType } from './stationTypes';

describe('stationTypeOf', () => {
  it.each([
    ['level', 'level'],
    ['flow', 'flow'],
    ['rainfall', 'rainfall'],
    ['Level', 'level'],
    ['temperature', 'other'],
    ['', 'other'],
    [undefined, 'other'],
  ] as [string | undefined, StationType][])('maps %s to %s', (parameter, type) => {
    expect(stationTypeOf(parameter)).toBe(type);
  });
});

describe('STATION_TYPES', () => {
  it('lists the types in key order with their labels and colours', () => {
    expect(
      Object.entries(STATION_TYPES).map(([type, { label, colour }]) => [type, label, colour]),
    ).toEqual([
      ['level', 'River level', '#d32f2f'],
      ['flow', 'Flow', '#2e7d32'],
      ['rainfall', 'Rainfall', '#1565c0'],
      ['other', 'Other', '#757575'],
    ]);
  });

  it.each(Object.entries(STATION_TYPES))('draws %s as an SVG in its colour', (_, style) => {
    const prefix = 'data:image/svg+xml,';
    expect(style.iconUrl.startsWith(prefix)).toBe(true);
    const svg = decodeURIComponent(style.iconUrl.slice(prefix.length));
    expect(svg).toMatch(/^<svg /);
    expect(svg).toContain(`fill="${style.colour}"`);
    expect(svg).toMatch(/<\/svg>$/);
  });

  it('gives each type its own icon', () => {
    const urls = Object.values(STATION_TYPES).map((style) => style.iconUrl);
    expect(new Set(urls).size).toBe(urls.length);
  });
});

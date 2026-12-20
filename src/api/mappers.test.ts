import { apiSearchResponse, apiSearchResult } from '../../test/fixtures';
import {
  toDailyReadings,
  toReadings,
  toStationDetails,
  toSearchResults,
  toStations,
  type ApiDailyReadings,
  type ApiStationDetails,
} from './mappers';

describe('toStations', () => {
  it('maps every field and drops stations without a location', () => {
    expect(
      toStations({
        stations: [
          {
            reference: 'E1',
            label: 'Milford',
            location: { latitude: 52.79, longitude: -2.03 },
            measures: [{ id: 'm1', parameter: 'level', qualifier: 'Stage' }],
          },
          { reference: 'E2', label: 'Nowhere', location: null, measures: [] },
        ],
      }),
    ).toEqual([
      {
        reference: 'E1',
        label: 'Milford',
        lat: 52.79,
        lon: -2.03,
        measures: [{ id: 'm1', parameter: 'level', qualifier: 'Stage', unit: null }],
      },
    ]);
  });
});

describe('toStationDetails', () => {
  const full: ApiStationDetails = {
    reference: 'E1',
    label: 'Milford',
    town: 'Milford',
    river_name: 'River Sow',
    ea_area: 'West Midlands',
    ea_region: 'Midlands',
    location: { latitude: 52.79, longitude: -2.03 },
    typical_range: { low: 0.1, high: 1.2 },
    measures: [
      {
        id: 'm1',
        parameter: 'level',
        qualifier: 'Stage',
        datum_type: null,
        period_seconds: 900,
        unit: 'm',
        value_type: 'instantaneous',
      },
    ],
  };

  it('maps every field', () => {
    expect(toStationDetails(full)).toEqual({
      reference: 'E1',
      label: 'Milford',
      town: 'Milford',
      riverName: 'River Sow',
      eaArea: 'West Midlands',
      eaRegion: 'Midlands',
      location: { lat: 52.79, lon: -2.03 },
      typicalRange: { low: 0.1, high: 1.2 },
      measures: [{ id: 'm1', parameter: 'level', qualifier: 'Stage', unit: 'm' }],
    });
  });

  it('keeps missing values as null', () => {
    const details = toStationDetails({
      ...full,
      town: null,
      river_name: null,
      ea_area: null,
      ea_region: null,
      location: null,
      typical_range: null,
      measures: [],
    });
    expect(details).toMatchObject({
      town: null,
      riverName: null,
      eaArea: null,
      eaRegion: null,
      location: null,
      typicalRange: null,
      measures: [],
    });
  });
});

describe('toDailyReadings', () => {
  const raw: ApiDailyReadings = {
    reference: 'E1',
    start: '2026-01-01',
    end: '2026-01-02',
    measures: [
      {
        id: 'm1',
        parameter: 'level',
        qualifier: 'Stage',
        unit: 'm',
        readings: [
          { date: '2026-01-01', max_value: 0.5 },
          { date: '2026-01-02', max_value: 0.7 },
        ],
      },
    ],
  };

  it("maps the chosen measure's readings", () => {
    expect(toDailyReadings(raw, 'm1')).toEqual([
      { date: '2026-01-01', maxValue: 0.5 },
      { date: '2026-01-02', maxValue: 0.7 },
    ]);
  });

  it('returns no readings when the measure is missing', () => {
    expect(toDailyReadings(raw, 'other')).toEqual([]);
  });
});

describe('toReadings', () => {
  it('returns readings oldest first', () => {
    expect(
      toReadings({
        items: [
          { dateTime: '2026-01-02T00:15:00Z', value: 2 },
          { dateTime: '2026-01-02T00:00:00Z', value: 1 },
        ],
      }),
    ).toEqual([
      { dateTime: '2026-01-02T00:00:00Z', value: 1 },
      { dateTime: '2026-01-02T00:15:00Z', value: 2 },
    ]);
  });
});

describe('toSearchResults', () => {
  it('maps every field in order, with the type from the first measure', () => {
    expect(toSearchResults(apiSearchResponse)).toEqual({
      query: 'wye ross',
      total: 2,
      suggestions: [
        {
          reference: '055002',
          label: 'Ross-on-Wye',
          town: 'Ross-on-Wye',
          riverName: 'River Wye',
          stationType: 'level',
          matchedOn: 'riverName',
        },
        {
          reference: 'R1',
          label: 'Ross Rain Gauge',
          town: null,
          riverName: null,
          stationType: 'other',
          matchedOn: 'label',
        },
      ],
    });
  });

  it.each([
    ['reference', 'reference'],
    ['label', 'label'],
    ['town', 'town'],
    ['river_name', 'riverName'],
  ] as const)('maps matched_on %s to %s', (raw, mapped) => {
    const result = toSearchResults({
      ...apiSearchResponse,
      results: [
        {
          ...apiSearchResult,
          matched_on: raw,
          measures: [{ id: 'm', parameter: 'rainfall', qualifier: null }],
        },
      ],
    });
    expect(result.suggestions[0]).toMatchObject({ matchedOn: mapped, stationType: 'rainfall' });
  });

  it('maps an empty result', () => {
    expect(toSearchResults({ query: 'zz', limit: 8, total: 0, results: [] })).toEqual({
      query: 'zz',
      total: 0,
      suggestions: [],
    });
  });
});

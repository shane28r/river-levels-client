import type { ApiSearchResponse } from '../src/api/mappers';
import type { SearchResults, StationSuggestion } from '../src/types/search';
import type { Measure, StationDetails } from '../src/types/station';

export const stage: Measure = {
  id: 'E1-level-stage',
  parameter: 'level',
  qualifier: 'Stage',
  unit: 'm',
};

export const milford: StationDetails = {
  reference: 'E1',
  label: 'Milford',
  town: 'Milford',
  riverName: 'River Sow',
  eaArea: 'West Midlands',
  eaRegion: 'Midlands',
  location: { lat: 52.79, lon: -2.03 },
  typicalRange: { low: 0.1, high: 1.2 },
  measures: [stage],
};

type ApiSearchResult = ApiSearchResponse['results'][number];

/** One raw search result. */
export const apiSearchResult: ApiSearchResult = {
  reference: '055002',
  label: 'Ross-on-Wye',
  town: 'Ross-on-Wye',
  river_name: 'River Wye',
  location: { latitude: 51.91, longitude: -2.58 },
  measures: [{ id: '055002-level-stage', parameter: 'level', qualifier: 'Stage' }],
  matched_on: 'river_name',
};

/** A search API response for "wye ross". */
export const apiSearchResponse: ApiSearchResponse = {
  query: 'wye ross',
  limit: 8,
  total: 2,
  results: [
    apiSearchResult,
    {
      reference: 'R1',
      label: 'Ross Rain Gauge',
      town: null,
      river_name: null,
      location: null,
      measures: [],
      matched_on: 'label',
    },
  ],
};

/** A suggestion, with any fields changed. */
export const suggestion = (fields: Partial<StationSuggestion> = {}): StationSuggestion => ({
  reference: '055002',
  label: 'Ross-on-Wye',
  town: 'Ross-on-Wye',
  riverName: 'River Wye',
  stationType: 'level',
  matchedOn: 'label',
  ...fields,
});

/** Search results holding these suggestions; total defaults to how many there are. */
export const searchResults = (
  query: string,
  suggestions: StationSuggestion[],
  total = suggestions.length,
): SearchResults => ({ query, total, suggestions });

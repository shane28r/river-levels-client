import { stationTypeOf } from '../lib/stationTypes';
import type { DailyReading, Reading } from '../types/reading';
import type { MatchedField, SearchResults } from '../types/search';
import type { Measure, Station, StationDetails } from '../types/station';

// Raw responses from the River Levels API. They are mapped to the app's own types below.

interface ApiLocation {
  latitude: number;
  longitude: number;
}

interface ApiMeasure {
  id: string;
  parameter: string;
  qualifier: string | null;
}

interface ApiStation {
  reference: string;
  label: string;
  location: ApiLocation | null;
  measures: ApiMeasure[];
}

export interface ApiStationList {
  stations: ApiStation[];
}

interface ApiMeasureDetails extends ApiMeasure {
  datum_type: string | null;
  period_seconds: number | null;
  unit: string | null;
  value_type: string | null;
}

export interface ApiStationDetails {
  reference: string;
  label: string;
  town: string | null;
  river_name: string | null;
  ea_area: string | null;
  ea_region: string | null;
  location: ApiLocation | null;
  typical_range: { low: number | null; high: number | null } | null;
  measures: ApiMeasureDetails[];
}

interface ApiDailyMeasure extends ApiMeasure {
  unit: string | null;
  readings: { date: string; max_value: number }[];
}

export interface ApiDailyReadings {
  reference: string;
  start: string;
  end: string;
  measures: ApiDailyMeasure[];
}

interface ApiSearchResult {
  reference: string;
  label: string;
  town: string | null;
  river_name: string | null;
  /** Not used: the suggestion doesn't show it and the station page loads its own. */
  location: ApiLocation | null;
  measures: ApiMeasure[];
  matched_on: 'reference' | 'label' | 'town' | 'river_name';
}

/** Response of `GET /search/stations`. */
export interface ApiSearchResponse {
  query: string;
  limit: number;
  total: number;
  results: ApiSearchResult[];
}

/** Response of the Environment Agency's `/id/measures/{id}/readings`. */
export interface EaReadings {
  items: { dateTime: string; value: number }[];
}

const toMeasure = ({ id, parameter, qualifier }: ApiMeasure, unit: string | null): Measure => ({
  id,
  parameter,
  qualifier,
  unit,
});

/** Stations that can be drawn on the map: those without a location are dropped. */
export const toStations = (raw: ApiStationList): Station[] =>
  raw.stations.flatMap(({ reference, label, location, measures }) =>
    location
      ? [
          {
            reference,
            label,
            lat: location.latitude,
            lon: location.longitude,
            measures: measures.map((measure) => toMeasure(measure, null)),
          },
        ]
      : [],
  );

export const toStationDetails = (raw: ApiStationDetails): StationDetails => ({
  reference: raw.reference,
  label: raw.label,
  town: raw.town,
  riverName: raw.river_name,
  eaArea: raw.ea_area,
  eaRegion: raw.ea_region,
  location: raw.location ? { lat: raw.location.latitude, lon: raw.location.longitude } : null,
  typicalRange: raw.typical_range
    ? { low: raw.typical_range.low, high: raw.typical_range.high }
    : null,
  measures: raw.measures.map((measure) => toMeasure(measure, measure.unit)),
});

/** The daily maxima of one measure, or none if the response doesn't include it. */
export const toDailyReadings = (raw: ApiDailyReadings, measureId: string): DailyReading[] =>
  (raw.measures.find((measure) => measure.id === measureId)?.readings ?? []).map(
    ({ date, max_value }) => ({ date, maxValue: max_value }),
  );

/** EA readings, oldest first (the API returns them newest first when sorted). */
export const toReadings = (raw: EaReadings): Reading[] =>
  raw.items
    .map(({ dateTime, value }) => ({ dateTime, value }))
    .sort((a, b) => Date.parse(a.dateTime) - Date.parse(b.dateTime));

const MATCHED_FIELDS: Record<ApiSearchResult['matched_on'], MatchedField> = {
  reference: 'reference',
  label: 'label',
  town: 'town',
  river_name: 'riverName',
};

/** Search results in the API's order (best first). */
export const toSearchResults = (raw: ApiSearchResponse): SearchResults => ({
  query: raw.query,
  total: raw.total,
  suggestions: raw.results.map((result) => ({
    reference: result.reference,
    label: result.label,
    town: result.town,
    riverName: result.river_name,
    stationType: stationTypeOf(result.measures[0]?.parameter),
    matchedOn: MATCHED_FIELDS[result.matched_on],
  })),
});

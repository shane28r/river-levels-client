/** One thing a station measures, such as river stage or rainfall. */
export interface Measure {
  /** The Environment Agency's measure id, also used by its real-time API. */
  id: string;
  /** For example `level`, `flow` or `rainfall`. */
  parameter: string;
  qualifier: string | null;
  /** Unit of the values, such as `m` or `mm`. Only the station details endpoint gives it. */
  unit: string | null;
}

/** A station as drawn on the map. Stations without a location are left out. */
export interface Station {
  reference: string;
  label: string;
  lat: number;
  lon: number;
  measures: Measure[];
}

export interface StationDetails {
  reference: string;
  label: string;
  town: string | null;
  riverName: string | null;
  eaArea: string | null;
  eaRegion: string | null;
  location: { lat: number; lon: number } | null;
  typicalRange: { low: number | null; high: number | null } | null;
  measures: Measure[];
}

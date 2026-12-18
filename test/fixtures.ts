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

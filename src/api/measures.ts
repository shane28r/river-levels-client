import type { Measure } from '../types/station';

/**
 * Choose the one measure to show for a station: river stage, then any level, then the first.
 * Measures are never merged, because their units differ.
 */
export const selectMeasure = (measures: readonly Measure[]): Measure | undefined =>
  measures.find((m) => m.parameter === 'level' && m.qualifier === 'Stage') ??
  measures.find((m) => m.parameter === 'level') ??
  measures[0];

import type { Reading } from '../types/reading';
import { eaClient } from './client';
import { toReadings, type EaReadings } from './mappers';

/** Enough for seven days of readings every five minutes (2,016); the EA API allows 10,000. */
export const RECENT_READINGS_LIMIT = 2100;

/** Readings of one measure since a moment, oldest first, from the Environment Agency. */
export const getRecentReadings = async (
  measureId: string,
  since: Date,
  signal: AbortSignal,
): Promise<Reading[]> => {
  const { data } = await eaClient.get<EaReadings>(
    `id/measures/${encodeURIComponent(measureId)}/readings`,
    {
      params: { since: since.toISOString(), _sorted: true, _limit: RECENT_READINGS_LIMIT },
      signal,
    },
  );
  return toReadings(data);
};

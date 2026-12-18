import type { Reading } from '../types/reading';
import { eaClient } from './client';
import { toReadings, type EaReadings } from './mappers';
import { withRetry } from './retry';

/** Enough for 48 hours of readings every five minutes (576), with a margin; the EA API allows 10,000. */
export const RECENT_READINGS_LIMIT = 600;

/**
 * Readings of one measure since a moment, oldest first, from the Environment Agency.
 * A timeout, network failure or 5xx is retried once.
 */
export const getRecentReadings = async (
  measureId: string,
  since: Date,
  signal: AbortSignal,
): Promise<Reading[]> => {
  const { data } = await withRetry(() =>
    eaClient.get<EaReadings>(`id/measures/${encodeURIComponent(measureId)}/readings`, {
      params: { since: since.toISOString(), _sorted: true, _limit: RECENT_READINGS_LIMIT },
      signal,
    }),
  );
  return toReadings(data);
};

import type { SearchResults } from '../types/search';
import { apiClient } from './client';
import { toSearchResults, type ApiSearchResponse } from './mappers';

/** How many suggestions to ask for. */
export const SEARCH_LIMIT = 8;

/** Stations matching a normalised query (see `normaliseQuery`), best match first. */
export const searchStations = async (
  query: string,
  signal: AbortSignal,
): Promise<SearchResults> => {
  const { data } = await apiClient.get<ApiSearchResponse>('search/stations', {
    params: { q: query, limit: SEARCH_LIMIT },
    signal,
  });
  return toSearchResults(data);
};

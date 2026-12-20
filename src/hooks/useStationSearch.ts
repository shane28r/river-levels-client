import { useCallback, useEffect, useState } from 'react';
import type { ApiProblem } from '../api/errors';
import { searchStations } from '../api/searchApi';
import { createLruCache } from '../lib/lruCache';
import { canSearch, normaliseQuery } from '../lib/searchQuery';
import type { SearchResults } from '../types/search';
import { useApiRequest } from './useApiRequest';
import { useDebouncedValue } from './useDebouncedValue';

/** How long typing must pause before a search is sent. */
export const SEARCH_DEBOUNCE_MS = 150;
/** How long a search runs before the loading indicator shows. */
export const SLOW_SEARCH_MS = 400;
/** How many queries' results are remembered for the life of the page. */
export const SEARCH_CACHE_SIZE = 50;

export type SearchView =
  /** Nothing to search: the query is too short or has no letters or digits. */
  | { status: 'idle' }
  /** `previous` is the last results shown, kept so the list doesn't flicker. */
  | { status: 'loading'; previous: SearchResults | null; slow: boolean }
  | { status: 'success'; results: SearchResults }
  | { status: 'error'; problem: ApiProblem };

export type StationSearch = SearchView & {
  /** The normalised query as typed. */
  query: string;
  /** The query the view describes, which lags `query` while typing. */
  searchedQuery: string;
  /** Searches again after an error. */
  retry: () => void;
};

/**
 * Searches stations as the visitor types: normalises and debounces the query, answers repeated
 * queries from a cache, cancels superseded requests and keeps the previous results while loading.
 */
export function useStationSearch(rawQuery: string): StationSearch {
  const query = normaliseQuery(rawQuery);
  const searchedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  // Hide suggestions at once when the query becomes unsearchable, without waiting for the debounce.
  const searchable = canSearch(query) && canSearch(searchedQuery);
  // The API ignores case, so the cache does too.
  const cacheKey = searchedQuery.toLowerCase();

  const [cache] = useState(() => createLruCache<SearchResults>(SEARCH_CACHE_SIZE));
  const cached = searchable ? cache.get(cacheKey) : undefined;

  const request = useApiRequest(
    searchable && cached === undefined ? cacheKey : null,
    async (signal) => {
      const results = await searchStations(searchedQuery, signal);
      // Only successes are kept, so Try again always goes to the network.
      cache.set(cacheKey, results);
      return results;
    },
  );

  // Each attempt gets its own token, so a retry starts its slow timer afresh.
  const [attempt, setAttempt] = useState(0);
  const requestToken = request.status === 'loading' ? `${attempt}:${cacheKey}` : null;
  const [slowToken, setSlowToken] = useState<string | null>(null);
  useEffect(() => {
    if (requestToken === null) {
      return undefined;
    }
    const timer = setTimeout(() => setSlowToken(requestToken), SLOW_SEARCH_MS);
    return () => clearTimeout(timer);
  }, [requestToken]);

  const { retry: retryRequest } = request;
  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
    retryRequest();
  }, [retryRequest]);

  let view: SearchView;
  if (!searchable) {
    view = { status: 'idle' };
  } else if (cached !== undefined) {
    view = { status: 'success', results: cached };
  } else if (request.status === 'success') {
    view = { status: 'success', results: request.data };
  } else if (request.status === 'error') {
    view = { status: 'error', problem: request.problem };
  } else {
    view = { status: 'loading', previous: null, slow: slowToken === requestToken };
  }

  // The last results shown, remembered across renders (React's "previous render" pattern).
  const shown = view.status === 'success' ? view.results : null;
  const [previous, setPrevious] = useState<SearchResults | null>(null);
  if (view.status === 'idle' && previous !== null) {
    setPrevious(null);
  } else if (shown !== null && shown !== previous) {
    setPrevious(shown);
  }
  if (view.status === 'loading') {
    view = { ...view, previous };
  }

  return { ...view, query, searchedQuery, retry };
}

import { act, renderHook } from '@testing-library/react';
import { deferred, type Deferred } from '../../test/deferred';
import { searchResults, suggestion } from '../../test/fixtures';
import { httpError } from '../../test/http';
import { searchStations } from '../api/searchApi';
import type { SearchResults } from '../types/search';
import { SEARCH_DEBOUNCE_MS, SLOW_SEARCH_MS, useStationSearch } from './useStationSearch';

vi.mock('../api/searchApi', () => ({ searchStations: vi.fn() }));

const search = vi.mocked(searchStations);

/** Each call to the mocked API gets a promise the test settles. */
const pending: Deferred<SearchResults>[] = [];
const signals: AbortSignal[] = [];

const results = (query: string, count = 1) =>
  searchResults(
    query,
    Array.from({ length: count }, (_, i) => suggestion({ reference: `${query}-${i}` })),
  );

/** Lets settled promises reach React. */
const flush = () => act(async () => {});

const settle = async (index: number, value: SearchResults) => {
  pending[index]?.resolve(value);
  await flush();
};

const renderSearch = (query = '') =>
  renderHook(({ q }) => useStationSearch(q), { initialProps: { q: query } });

describe('useStationSearch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    pending.length = 0;
    signals.length = 0;
    search.mockReset();
    search.mockImplementation((_query, signal) => {
      const next = deferred<SearchResults>();
      pending.push(next);
      signals.push(signal);
      return next.promise;
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const wait = (ms: number) => {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  };

  it('is idle and sends nothing under 2 characters or without letters and digits', () => {
    const { result, rerender } = renderSearch('w');
    wait(SEARCH_DEBOUNCE_MS);
    expect(result.current.status).toBe('idle');
    rerender({ q: ' -- ' });
    wait(SEARCH_DEBOUNCE_MS);
    expect(result.current).toMatchObject({ status: 'idle', query: '--' });
    expect(search).not.toHaveBeenCalled();
  });

  it('sends one normalised request after a burst of typing', async () => {
    const { result, rerender } = renderSearch();
    rerender({ q: 'wy' });
    wait(100);
    rerender({ q: 'wye ' });
    wait(100);
    rerender({ q: '  wye\tross' });
    expect(search).not.toHaveBeenCalled();
    wait(SEARCH_DEBOUNCE_MS);
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith('wye ross', expect.any(AbortSignal));
    expect(result.current).toMatchObject({ status: 'loading', previous: null, slow: false });
    const found = results('wye ross', 2);
    await settle(0, found);
    expect(result.current).toMatchObject({
      status: 'success',
      results: found,
      query: 'wye ross',
      searchedQuery: 'wye ross',
    });
  });

  it('cancels a superseded request and ignores its late result', async () => {
    const { result, rerender } = renderSearch('wy');
    wait(SEARCH_DEBOUNCE_MS);
    rerender({ q: 'wye' });
    wait(SEARCH_DEBOUNCE_MS);
    expect(signals[0]?.aborted).toBe(true);
    await settle(0, results('wy'));
    expect(result.current.status).toBe('loading');
    const wye = results('wye');
    await settle(1, wye);
    expect(result.current).toMatchObject({ status: 'success', results: wye });
  });

  it('keeps the previous results while the next search loads, and flags a slow one', async () => {
    const { result, rerender } = renderSearch('wy');
    wait(SEARCH_DEBOUNCE_MS);
    const wy = results('wy');
    await settle(0, wy);
    rerender({ q: 'wye' });
    wait(SEARCH_DEBOUNCE_MS);
    expect(result.current).toMatchObject({ status: 'loading', previous: wy, slow: false });
    wait(SLOW_SEARCH_MS - 1);
    expect(result.current).toMatchObject({ slow: false });
    wait(1);
    expect(result.current).toMatchObject({ status: 'loading', previous: wy, slow: true });
  });

  it('describes the debounced query while typing runs ahead', async () => {
    const { result, rerender } = renderSearch('wy');
    wait(SEARCH_DEBOUNCE_MS);
    await settle(0, results('wy'));
    rerender({ q: 'wye' });
    expect(result.current).toMatchObject({ status: 'success', query: 'wye', searchedQuery: 'wy' });
  });

  it('answers a repeated query from the cache, ignoring case, with no request', async () => {
    const { result, rerender } = renderSearch('wye');
    wait(SEARCH_DEBOUNCE_MS);
    const wye = results('wye');
    await settle(0, wye);
    rerender({ q: 'wye r' });
    wait(SEARCH_DEBOUNCE_MS);
    await settle(1, results('wye r'));
    rerender({ q: 'WYE' });
    wait(SEARCH_DEBOUNCE_MS);
    expect(search).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ status: 'success', results: wye });
  });

  it('hides results at once when the query becomes too short, and forgets them', async () => {
    const { result, rerender } = renderSearch('wy');
    wait(SEARCH_DEBOUNCE_MS);
    await settle(0, results('wy'));
    rerender({ q: 'w' });
    expect(result.current.status).toBe('idle');
    wait(SEARCH_DEBOUNCE_MS);
    rerender({ q: 'th' });
    wait(SEARCH_DEBOUNCE_MS);
    expect(result.current).toMatchObject({ status: 'loading', previous: null });
  });

  it('reports an error, does not cache it, and retries', async () => {
    const { result, rerender } = renderSearch('wye');
    wait(SEARCH_DEBOUNCE_MS);
    pending[0]?.reject(httpError(503));
    await flush();
    expect(result.current).toMatchObject({ status: 'error', problem: { kind: 'unavailable' } });

    act(() => {
      result.current.retry();
    });
    expect(search).toHaveBeenCalledTimes(2);
    expect(result.current).toMatchObject({ status: 'loading', slow: false });
    wait(SLOW_SEARCH_MS);
    expect(result.current).toMatchObject({ slow: true });
    pending[1]?.reject(httpError(503));
    await flush();

    // Coming back to the query asks again, because errors are not cached.
    rerender({ q: 'wy' });
    wait(SEARCH_DEBOUNCE_MS);
    rerender({ q: 'wye' });
    wait(SEARCH_DEBOUNCE_MS);
    expect(search).toHaveBeenCalledTimes(4);
  });
});

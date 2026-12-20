import { apiSearchResponse } from '../../test/fixtures';
import { httpError } from '../../test/http';
import { apiClient } from './client';
import { SEARCH_LIMIT, searchStations } from './searchApi';

const signal = new AbortController().signal;

describe('searchStations', () => {
  it('asks for 8 stations matching the query and maps the response', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: apiSearchResponse });
    const results = await searchStations('wye ross', signal);
    expect(get).toHaveBeenCalledWith('search/stations', {
      params: { q: 'wye ross', limit: 8 },
      signal,
    });
    expect(SEARCH_LIMIT).toBe(8);
    expect(results.total).toBe(2);
    expect(results.suggestions.map((s) => s.reference)).toEqual(['055002', 'R1']);
  });

  it('passes errors on', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(httpError(503));
    await expect(searchStations('wye', signal)).rejects.toThrow();
  });
});

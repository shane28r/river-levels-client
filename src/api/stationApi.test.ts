import { httpError, networkError } from '../../test/http';
import { apiClient, eaClient } from './client';
import { getRecentReadings, RECENT_READINGS_LIMIT } from './floodApi';
import { getDailyReadings, getStation, getStations } from './stationApi';

const signal = new AbortController().signal;

const stubGet = (client: typeof apiClient, data: unknown) =>
  vi.spyOn(client, 'get').mockResolvedValue({ data });

describe('stationApi', () => {
  it('gets the station list', async () => {
    const get = stubGet(apiClient, { stations: [] });
    await expect(getStations(signal)).resolves.toEqual([]);
    expect(get).toHaveBeenCalledWith('stations', { signal });
  });

  it('sends the reference unchanged in case, percent-encoded', async () => {
    const get = stubGet(apiClient, {
      reference: 'ab c/1',
      label: 'x',
      town: null,
      river_name: null,
      ea_area: null,
      ea_region: null,
      location: null,
      typical_range: null,
      measures: [],
    });
    await getStation('ab c/1', signal);
    expect(get).toHaveBeenCalledWith('stations/ab%20c%2F1', { signal });
  });

  it('asks for one measure over an inclusive window', async () => {
    const get = stubGet(apiClient, { reference: 'E1', start: '', end: '', measures: [] });
    await getDailyReadings('e1', 'm1', { start: '2025-01-01', end: '2025-12-31' }, signal);
    expect(get).toHaveBeenCalledWith('stations/e1/readings/daily', {
      params: { start: '2025-01-01', end: '2025-12-31', measure: 'm1' },
      signal,
    });
  });
});

describe('floodApi', () => {
  it('asks the EA for one measure since a moment, with a high enough limit', async () => {
    const get = stubGet(eaClient, { items: [] });
    await getRecentReadings('E1-level/x', new Date('2026-12-11T10:00:00Z'), signal);
    expect(get).toHaveBeenCalledWith('id/measures/E1-level%2Fx/readings', {
      params: { since: '2026-12-11T10:00:00.000Z', _sorted: true, _limit: RECENT_READINGS_LIMIT },
      signal,
    });
    // 48 hours at one reading every five minutes, within the EA's limit.
    expect(RECENT_READINGS_LIMIT).toBeGreaterThanOrEqual(48 * 12);
    expect(RECENT_READINGS_LIMIT).toBeLessThanOrEqual(10_000);
  });

  it('waits 20 seconds for the EA and 10 for the River Levels API', () => {
    expect(eaClient.defaults.timeout).toBe(20_000);
    expect(apiClient.defaults.timeout).toBe(10_000);
  });

  it('retries a failed EA request once', async () => {
    const get = vi
      .spyOn(eaClient, 'get')
      .mockRejectedValueOnce(networkError())
      .mockResolvedValue({ data: { items: [{ dateTime: '2026-12-18T09:00:00Z', value: 0.4 }] } });
    await expect(getRecentReadings('E1', new Date(), signal)).resolves.toEqual([
      { dateTime: '2026-12-18T09:00:00Z', value: 0.4 },
    ]);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('does not retry a 404 from the EA', async () => {
    const get = vi.spyOn(eaClient, 'get').mockRejectedValue(httpError(404));
    await expect(getRecentReadings('E1', new Date(), signal)).rejects.toThrow();
    expect(get).toHaveBeenCalledTimes(1);
  });
});

import type { MonthWindow } from '../lib/dateWindow';
import type { DailyReading } from '../types/reading';
import type { Station, StationDetails } from '../types/station';
import { apiClient } from './client';
import {
  toDailyReadings,
  toStationDetails,
  toStations,
  type ApiDailyReadings,
  type ApiStationDetails,
  type ApiStationList,
} from './mappers';

/** References are sent exactly as given (the API matches case), percent-encoded. */
const stationPath = (reference: string) => `stations/${encodeURIComponent(reference)}`;

/** Every station that has a location. */
export const getStations = async (signal: AbortSignal): Promise<Station[]> => {
  const { data } = await apiClient.get<ApiStationList>('stations', { signal });
  return toStations(data);
};

export const getStation = async (
  reference: string,
  signal: AbortSignal,
): Promise<StationDetails> => {
  const { data } = await apiClient.get<ApiStationDetails>(stationPath(reference), { signal });
  return toStationDetails(data);
};

/** Daily maxima of one measure over a window of UTC days (both ends inclusive). */
export const getDailyReadings = async (
  reference: string,
  measureId: string,
  window: MonthWindow,
  signal: AbortSignal,
): Promise<DailyReading[]> => {
  const { data } = await apiClient.get<ApiDailyReadings>(
    `${stationPath(reference)}/readings/daily`,
    {
      params: { start: window.start, end: window.end, measure: measureId },
      signal,
    },
  );
  return toDailyReadings(data, measureId);
};

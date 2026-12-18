import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';

/** An axios error for an HTTP response with this status. */
export const httpError = (status: number): AxiosError =>
  new AxiosError('failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: {},
  } as AxiosResponse);

/** An axios error for a request that got no response. */
export const networkError = (): AxiosError => new AxiosError('Network Error', 'ERR_NETWORK');

import axios, { isCancel } from 'axios';

const DEFAULT_API_URL = 'http://localhost:8000/api/v1/';

/** Client for the River Levels API. */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? DEFAULT_API_URL,
  timeout: 10_000,
  headers: { Accept: 'application/json, application/problem+json' },
});

/** Client for the Environment Agency's real-time flood-monitoring API. */
export const eaClient = axios.create({
  baseURL: 'https://environment.data.gov.uk/flood-monitoring/',
  // The EA is sometimes slow, so it gets longer than our own API.
  timeout: 20_000,
  headers: { Accept: 'application/json' },
});

const logFailure = (error: unknown) => {
  if (!isCancel(error) && axios.isAxiosError(error)) {
    // Status and URL only: response bodies stay out of the console.
    console.error('Request failed:', error.response?.status ?? error.code, error.config?.url);
  }
  return Promise.reject(error instanceof Error ? error : new Error(String(error)));
};

apiClient.interceptors.response.use(undefined, logFailure);
eaClient.interceptors.response.use(undefined, logFailure);

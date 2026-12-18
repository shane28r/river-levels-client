import { classifyError, isCancelled } from './errors';

/** No response (timeout, network, CORS) or a 5xx, and not cancelled on purpose. */
export const isRetryable = (error: unknown): boolean =>
  !isCancelled(error) && classifyError(error).kind === 'unavailable';

/**
 * Run a request; if it fails in a retryable way, run it once more and return that result.
 * The retry is immediate: there is only one, so there is nothing to back off from.
 */
export const withRetry = async <T>(request: () => Promise<T>): Promise<T> => {
  try {
    return await request();
  } catch (error) {
    if (!isRetryable(error)) {
      throw error;
    }
    return request();
  }
};

import { CanceledError } from 'axios';
import { httpError, networkError } from '../../test/http';
import { isRetryable, withRetry } from './retry';

describe('isRetryable', () => {
  it.each([
    ['a network failure or timeout', networkError()],
    ['a 500', httpError(500)],
    ['a 503', httpError(503)],
  ])('retries %s', (_, error) => {
    expect(isRetryable(error)).toBe(true);
  });

  it.each([
    ['a 400', httpError(400)],
    ['a 404', httpError(404)],
    ['a 429', httpError(429)],
    ['a cancelled request', new CanceledError()],
    ['an aborted fetch', new DOMException('aborted', 'AbortError')],
    ['a non-HTTP error', new Error('bug')],
  ])('does not retry %s', (_, error) => {
    expect(isRetryable(error)).toBe(false);
  });
});

describe('withRetry', () => {
  it('returns the first result without retrying', async () => {
    const request = vi.fn().mockResolvedValue('ok');
    await expect(withRetry(request)).resolves.toBe('ok');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('retries a retryable failure once and returns the second result', async () => {
    const request = vi.fn().mockRejectedValueOnce(networkError()).mockResolvedValue('ok');
    await expect(withRetry(request)).resolves.toBe('ok');
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('gives up after the second failure', async () => {
    const second = httpError(503);
    const request = vi.fn().mockRejectedValueOnce(networkError()).mockRejectedValueOnce(second);
    await expect(withRetry(request)).rejects.toBe(second);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('does not retry a failure that is not retryable', async () => {
    const error = httpError(404);
    const request = vi.fn().mockRejectedValue(error);
    await expect(withRetry(request)).rejects.toBe(error);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('does not retry a cancelled request', async () => {
    const error = new CanceledError();
    const request = vi.fn().mockRejectedValue(error);
    await expect(withRetry(request)).rejects.toBe(error);
    expect(request).toHaveBeenCalledTimes(1);
  });
});

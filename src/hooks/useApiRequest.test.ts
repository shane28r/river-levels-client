import { networkError } from '../../test/http';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useApiRequest } from './useApiRequest';

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
}

const deferred = <T>(): Deferred<T> => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe('useApiRequest', () => {
  it('goes from loading to success', async () => {
    const { result } = renderHook(() => useApiRequest('a', () => Promise.resolve(42)));
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current).toMatchObject({ status: 'success', data: 42 }));
  });

  it('classifies a failure', async () => {
    const { result } = renderHook(() => useApiRequest('a', () => Promise.reject(networkError())));
    await waitFor(() =>
      expect(result.current).toMatchObject({ status: 'error', problem: { kind: 'unavailable' } }),
    );
  });

  it('aborts the older request and ignores its late result', async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const signals: AbortSignal[] = [];
    const { result, rerender } = renderHook(
      ({ key }) =>
        useApiRequest(key, (signal) => {
          signals.push(signal);
          return key === 'a' ? first.promise : second.promise;
        }),
      { initialProps: { key: 'a' } },
    );

    rerender({ key: 'b' });
    expect(signals[0]?.aborted).toBe(true);

    await act(async () => {
      second.resolve('newer');
      first.resolve('older');
      await Promise.resolve();
    });
    await waitFor(() => expect(result.current).toMatchObject({ status: 'success', data: 'newer' }));
  });

  it('is idle for a null key and forgets the previous result', async () => {
    const initialProps: { key: string | null } = { key: 'a' };
    const { result, rerender } = renderHook(
      ({ key }) => useApiRequest(key, () => Promise.resolve('data')),
      { initialProps },
    );
    await waitFor(() => expect(result.current.status).toBe('success'));
    rerender({ key: null });
    expect(result.current.status).toBe('idle');
  });

  it('requests again on retry', async () => {
    const request = vi
      .fn<(signal: AbortSignal) => Promise<string>>()
      .mockRejectedValueOnce(networkError())
      .mockResolvedValueOnce('ok');
    const { result } = renderHook(() => useApiRequest('a', request));
    await waitFor(() => expect(result.current.status).toBe('error'));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current).toMatchObject({ status: 'success', data: 'ok' }));
    expect(request).toHaveBeenCalledTimes(2);
  });
});

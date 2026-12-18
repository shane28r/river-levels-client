import { useCallback, useEffect, useRef, useState } from 'react';
import { classifyError, isCancelled, type ApiProblem } from '../api/errors';

export type RequestState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; problem: ApiProblem };

type Settled<T> = { key: string; attempt: number; state: RequestState<T> };

/**
 * Run a request whenever `key` changes, cancelling the previous one, and track its state.
 * A `null` key means there is nothing to load. A cancelled request never updates the state,
 * so only the newest request's result is shown.
 */
export function useApiRequest<T>(
  key: string | null,
  request: (signal: AbortSignal) => Promise<T>,
): RequestState<T> & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);

  // The request is identified by its key, so a new function for the same key doesn't refetch.
  const latestRequest = useRef(request);
  useEffect(() => {
    latestRequest.current = request;
  });

  useEffect(() => {
    if (key === null) {
      return undefined;
    }
    const controller = new AbortController();
    latestRequest.current(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setSettled({ key, attempt, state: { status: 'success', data } });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted && !isCancelled(error)) {
          setSettled({ key, attempt, state: { status: 'error', problem: classifyError(error) } });
        }
      },
    );
    return () => controller.abort();
  }, [key, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // State is derived, not stored per key, so it can never show an older key's result.
  let state: RequestState<T>;
  if (key === null) {
    state = { status: 'idle' };
  } else if (settled && settled.key === key && settled.attempt === attempt) {
    state = settled.state;
  } else {
    state = { status: 'loading' };
  }
  return { ...state, retry };
}

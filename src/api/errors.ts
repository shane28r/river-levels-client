import { isAxiosError, isCancel } from 'axios';

/** What went wrong with a request, as far as the user needs to know. */
export type ApiProblem =
  { kind: 'not-found' } | { kind: 'invalid' } | { kind: 'unavailable' } | { kind: 'unexpected' };

export const classifyError = (error: unknown): ApiProblem => {
  if (!isAxiosError(error)) {
    return { kind: 'unexpected' };
  }
  const status = error.response?.status;
  if (status === undefined) {
    // No response at all: offline, refused, blocked by CORS or timed out.
    return { kind: 'unavailable' };
  }
  if (status === 404) {
    return { kind: 'not-found' };
  }
  if (status === 400 || status === 422) {
    return { kind: 'invalid' };
  }
  if (status >= 500) {
    return { kind: 'unavailable' };
  }
  return { kind: 'unexpected' };
};

/** True for a request that was cancelled on purpose because a newer one replaced it. */
export const isCancelled = (error: unknown): boolean =>
  isCancel(error) || (error instanceof DOMException && error.name === 'AbortError');

export interface ProblemMessage {
  text: string;
  canRetry: boolean;
}

/**
 * The message to show for a problem.
 * @param thing - What was asked for, such as "Station" (for "Station not found.").
 * @param service - The service that was called, such as "the River Levels service".
 */
export const problemMessage = (
  problem: ApiProblem,
  thing: string,
  service: string,
): ProblemMessage => {
  switch (problem.kind) {
    case 'not-found':
      return { text: `${thing} not found.`, canRetry: false };
    case 'invalid':
      return { text: 'The request was not valid.', canRetry: false };
    case 'unavailable':
      return { text: `Couldn't reach ${service}. Try again.`, canRetry: true };
    case 'unexpected':
      return { text: 'Something went wrong.', canRetry: true };
  }
};

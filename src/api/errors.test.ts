import { AxiosError, AxiosHeaders, CanceledError, type AxiosResponse } from 'axios';
import { classifyError, isCancelled, problemMessage, type ApiProblem } from './errors';

const httpError = (status: number) =>
  new AxiosError('failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: {},
  } as AxiosResponse);

describe('classifyError', () => {
  it.each([
    [404, 'not-found'],
    [400, 'invalid'],
    [422, 'invalid'],
    [500, 'unavailable'],
    [503, 'unavailable'],
    [418, 'unexpected'],
  ])('maps HTTP %i to %s', (status, kind) => {
    expect(classifyError(httpError(status))).toEqual({ kind });
  });

  it('treats a network error as unavailable', () => {
    expect(classifyError(new AxiosError('Network Error', 'ERR_NETWORK'))).toEqual({
      kind: 'unavailable',
    });
  });

  it('treats a timeout as unavailable', () => {
    expect(classifyError(new AxiosError('timeout', 'ECONNABORTED'))).toEqual({
      kind: 'unavailable',
    });
  });

  it('treats anything else as unexpected', () => {
    expect(classifyError(new Error('boom'))).toEqual({ kind: 'unexpected' });
  });
});

describe('isCancelled', () => {
  it('recognises an axios cancellation', () => {
    expect(isCancelled(new CanceledError())).toBe(true);
  });

  it('recognises an AbortError', () => {
    expect(isCancelled(new DOMException('aborted', 'AbortError'))).toBe(true);
  });

  it('rejects other errors', () => {
    expect(isCancelled(new Error('boom'))).toBe(false);
    expect(isCancelled(new DOMException('other', 'NotFoundError'))).toBe(false);
  });
});

describe('problemMessage', () => {
  it.each<[ApiProblem['kind'], string, boolean]>([
    ['not-found', 'Station not found.', false],
    ['invalid', 'The request was not valid.', false],
    ['unavailable', "Couldn't reach the service. Try again.", true],
    ['unexpected', 'Something went wrong.', true],
  ])('describes %s', (kind, text, canRetry) => {
    expect(problemMessage({ kind }, 'Station', 'the service')).toEqual({ text, canRetry });
  });
});

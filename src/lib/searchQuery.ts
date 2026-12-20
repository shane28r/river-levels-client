/** The shortest query sent to the search API, in characters. */
export const MIN_QUERY_LENGTH = 2;
/** The longest query the search API accepts, in characters. */
export const MAX_QUERY_LENGTH = 100;

// Tabs and line breaks separate words, so they become spaces; every other control character goes.
const BREAKS = /[\t\n\v\f\r\u0085\u2028\u2029]/g;
const CONTROL = /\p{Cc}/gu;
const WHITESPACE_RUN = /\s+/g;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const WORD = /[\p{L}\p{N}]+/gu;

/** Characters as the API counts them (code points, so an emoji is one). */
const characters = (text: string): string[] => Array.from(text);

/**
 * The query as the search API sees it: control characters removed, whitespace collapsed to
 * single spaces, trimmed, and no longer than the API accepts.
 */
export const normaliseQuery = (text: string): string => {
  const cleaned = text
    .replace(BREAKS, ' ')
    .replace(CONTROL, '')
    .replace(WHITESPACE_RUN, ' ')
    .trim();
  return characters(cleaned).slice(0, MAX_QUERY_LENGTH).join('').trim();
};

/** True for a normalised query worth sending: 2+ characters and at least one letter or digit. */
export const canSearch = (query: string): boolean =>
  characters(query).length >= MIN_QUERY_LENGTH && LETTER_OR_DIGIT.test(query);

/** The query's words, lower-cased, split the way the API splits words (for highlighting). */
export const queryTerms = (query: string): string[] => query.toLowerCase().match(WORD) ?? [];

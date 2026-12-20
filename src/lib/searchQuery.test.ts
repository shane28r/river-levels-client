import {
  canSearch,
  MAX_QUERY_LENGTH,
  MIN_QUERY_LENGTH,
  normaliseQuery,
  queryTerms,
} from './searchQuery';

describe('normaliseQuery', () => {
  it.each([
    ['  wye  ', 'wye'],
    ['river   wye', 'river wye'],
    ['river\twye', 'river wye'],
    ['river\r\nwye\n', 'river wye'],
    ['ri\u0000ver\u007f wye', 'river wye'],
    ['\u0085wye\u2028ross', 'wye ross'],
    ['', ''],
    [' \t ', ''],
  ])('turns %j into %j', (text, expected) => {
    expect(normaliseQuery(text)).toBe(expected);
  });

  it('keeps at most the API limit of characters, counting an emoji as one', () => {
    const long = '😀'.repeat(MAX_QUERY_LENGTH + 5);
    expect(Array.from(normaliseQuery(long))).toHaveLength(MAX_QUERY_LENGTH);
  });

  it('trims a space left at the end by the limit', () => {
    const text = `${'a'.repeat(MAX_QUERY_LENGTH - 1)} b`;
    expect(normaliseQuery(text)).toBe('a'.repeat(MAX_QUERY_LENGTH - 1));
  });
});

describe('canSearch', () => {
  it.each([
    ['', false],
    ['w', false],
    ['wy', true],
    ['--', false],
    ['-1', true],
    ['é.', true],
    ['😀', false],
    ['😀a', true],
  ])('%j is %s', (query, expected) => {
    expect(canSearch(query)).toBe(expected);
  });

  it('needs at least two characters', () => {
    expect(MIN_QUERY_LENGTH).toBe(2);
  });
});

describe('queryTerms', () => {
  it('splits into lower-case words the way the API does', () => {
    expect(queryTerms('River WYE')).toEqual(['river', 'wye']);
    expect(queryTerms("Ross-on St Mary's")).toEqual(['ross', 'on', 'st', 'mary', 's']);
    expect(queryTerms('Évreux 3400th')).toEqual(['évreux', '3400th']);
  });

  it('gives no terms for punctuation alone', () => {
    expect(queryTerms('-- .')).toEqual([]);
  });
});

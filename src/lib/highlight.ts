/** A piece of text, and whether it matched a search term. */
export interface Segment {
  text: string;
  match: boolean;
}

// Words are runs of letters and digits, the same rule the search API uses.
const WORD = /[\p{L}\p{N}]+/gu;

/** How many characters at the start of `word` the longest matching term covers (0 for none). */
const matchLength = (word: string, terms: readonly string[]): number =>
  terms.reduce(
    (longest, term) =>
      term.length > longest && word.slice(0, term.length).toLowerCase() === term
        ? term.length
        : longest,
    0,
  );

/** Appends a segment, skipping empty text. Matches never touch, so pieces need no joining. */
const push = (segments: Segment[], text: string, match: boolean) => {
  if (text !== '') {
    segments.push({ text, match });
  }
};

/**
 * Splits `text` so that the start of every word that starts with one of `terms` is marked.
 * Terms must be lower-case (see `queryTerms`). Where several terms match a word, the longest wins.
 */
export const highlightSegments = (text: string, terms: readonly string[]): Segment[] => {
  const segments: Segment[] = [];
  let position = 0;
  for (const found of text.matchAll(WORD)) {
    const length = matchLength(found[0], terms);
    if (length > 0) {
      push(segments, text.slice(position, found.index), false);
      push(segments, text.slice(found.index, found.index + length), true);
      position = found.index + length;
    }
  }
  push(segments, text.slice(position), false);
  return segments;
};

/** Marks the start of `text` (a station reference) when one of `terms` is a prefix of it. */
export const highlightPrefix = (text: string, terms: readonly string[]): Segment[] => {
  const segments: Segment[] = [];
  const length = matchLength(text, terms);
  push(segments, text.slice(0, length), true);
  push(segments, text.slice(length), false);
  return segments;
};

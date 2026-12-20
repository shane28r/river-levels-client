import { highlightPrefix, highlightSegments } from './highlight';

const marked = (text: string, terms: string[]) =>
  highlightSegments(text, terms)
    .map((segment) => (segment.match ? `[${segment.text}]` : segment.text))
    .join('');

describe('highlightSegments', () => {
  it('marks word starts, ignoring case', () => {
    expect(marked('River Thames', ['thame'])).toBe('River [Thame]s');
    expect(marked('KINGSTON', ['king'])).toBe('[KING]STON');
  });

  it('marks only the starts of words', () => {
    expect(marked('Kingston', ['ton'])).toBe('Kingston');
  });

  it('treats punctuation as a word break', () => {
    expect(marked('Ross-on-Wye', ['wye', 'on'])).toBe('Ross-[on]-[Wye]');
    expect(marked("St Mary's", ['mary'])).toBe("St [Mary]'s");
  });

  it('marks every word that matches any term', () => {
    expect(marked('Wye at Wyelands', ['wye'])).toBe('[Wye] at [Wye]lands');
    expect(marked('River Wye', ['river', 'wye'])).toBe('[River] [Wye]');
  });

  it('lets the longest term win', () => {
    expect(marked('Thameside', ['th', 'thame', 'tha'])).toBe('[Thame]side');
  });

  it('handles accented letters and digits', () => {
    expect(marked('Évreux 3400TH', ['évr', '3400'])).toBe('[Évr]eux [3400]TH');
  });

  it('joins neighbouring pieces and returns plain text when nothing matches', () => {
    expect(highlightSegments('River Wye', [])).toEqual([{ text: 'River Wye', match: false }]);
    expect(highlightSegments('', ['a'])).toEqual([]);
  });

  it('skips a term longer than the word', () => {
    expect(marked('Wye', ['wyelands'])).toBe('Wye');
  });
});

describe('highlightPrefix', () => {
  it('marks a matching prefix of the reference', () => {
    expect(highlightPrefix('3400TH', ['3400t'])).toEqual([
      { text: '3400T', match: true },
      { text: 'H', match: false },
    ]);
  });

  it('marks the whole reference', () => {
    expect(highlightPrefix('E2043', ['e2043'])).toEqual([{ text: 'E2043', match: true }]);
  });

  it('marks nothing when no term is a prefix', () => {
    expect(highlightPrefix('E2043', ['2043', 'river'])).toEqual([{ text: 'E2043', match: false }]);
  });
});

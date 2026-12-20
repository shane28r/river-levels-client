import { searchResults, suggestion } from '../../test/fixtures';
import { resultsMessage } from './searchMessage';

const some = (count: number) =>
  Array.from({ length: count }, (_, i) => suggestion({ reference: `R${i}` }));

describe('resultsMessage', () => {
  it.each([
    [0, 0, 'No stations found'],
    [1, 1, '1 station found'],
    [5, 5, '5 stations found'],
    [42, 8, '42 stations found, showing 8'],
  ])('total %s with %s shown says %j', (total, shown, message) => {
    expect(resultsMessage(searchResults('q', some(shown), total))).toBe(message);
  });
});

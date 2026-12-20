import type { SearchResults } from '../types/search';

/** What a screen reader hears once a search settles, such as "42 stations found, showing 8". */
export const resultsMessage = ({ total, suggestions }: SearchResults): string => {
  if (suggestions.length === 0) {
    return 'No stations found';
  }
  const found = total === 1 ? '1 station found' : `${total} stations found`;
  return total > suggestions.length ? `${found}, showing ${suggestions.length}` : found;
};

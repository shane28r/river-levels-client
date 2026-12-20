import type { StationType } from '../lib/stationTypes';

/** The station field a search matched best. */
export type MatchedField = 'reference' | 'label' | 'town' | 'riverName';

/** One station suggested by the search. */
export interface StationSuggestion {
  reference: string;
  label: string;
  town: string | null;
  riverName: string | null;
  /** From the first measure's parameter; no measures means 'other'. */
  stationType: StationType;
  matchedOn: MatchedField;
}

export interface SearchResults {
  /** The normalised query these results are for, as the API echoed it. */
  query: string;
  /** How many stations match in all, before the limit. */
  total: number;
  /** Best match first. */
  suggestions: StationSuggestion[];
}

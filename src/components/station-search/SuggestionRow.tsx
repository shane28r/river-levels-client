import { highlightPrefix, highlightSegments } from '../../lib/highlight';
import { STATION_TYPES } from '../../lib/stationTypes';
import type { StationSuggestion } from '../../types/search';
import HighlightedText from './HighlightedText';

interface SuggestionRowProps {
  suggestion: StationSuggestion;
  /** The query's lower-case words, highlighted wherever a word starts with one. */
  terms: string[];
}

/** One suggestion: type icon, station name, "river · town", and the reference. */
const SuggestionRow = ({ suggestion, terms }: SuggestionRowProps) => {
  const { label, riverName, town, reference, stationType, matchedOn } = suggestion;
  const details = [riverName, town].filter((part): part is string => Boolean(part));
  return (
    <>
      <img
        className="suggestion__icon"
        src={STATION_TYPES[stationType].iconUrl}
        alt=""
        title={STATION_TYPES[stationType].label}
        width={28}
        height={28}
      />
      <span className="suggestion__text">
        <span className="suggestion__name">
          <HighlightedText segments={highlightSegments(label, terms)} />
        </span>
        {details.length > 0 && (
          <span className="suggestion__details">
            {details.map((part, index) => (
              <span key={index}>
                {index > 0 && ' · '}
                <HighlightedText segments={highlightSegments(part, terms)} />
              </span>
            ))}
          </span>
        )}
      </span>
      <span
        className={`suggestion__reference${matchedOn === 'reference' ? ' suggestion__reference--matched' : ''}`}
      >
        <HighlightedText segments={highlightPrefix(reference, terms)} />
      </span>
    </>
  );
};

export default SuggestionRow;

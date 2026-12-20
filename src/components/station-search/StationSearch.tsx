import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { FiSearch, FiX } from 'react-icons/fi';
import { Link, useNavigate } from 'react-router';
import { useStationSearch } from '../../hooks/useStationSearch';
import { hasFinePointer } from '../../lib/pointer';
import { stationUrl } from '../../lib/routes';
import { resultsMessage } from '../../lib/searchMessage';
import { canSearch, MAX_QUERY_LENGTH, queryTerms } from '../../lib/searchQuery';
import type { SearchResults, StationSuggestion } from '../../types/search';
import VisuallyHidden from '../common/VisuallyHidden';
import SuggestionRow from './SuggestionRow';
import './StationSearch.css';

/** Lets the page focus the search box, for its `/` shortcut. */
export interface StationSearchHandle {
  focus: () => void;
}

const UNAVAILABLE = "Search isn't available right now.";

/**
 * The station search box: a WAI-ARIA combobox that suggests stations as the visitor types and
 * opens the chosen station's page. Focus stays in the input throughout.
 */
const StationSearch = forwardRef<StationSearchHandle>(function StationSearch(_props, ref) {
  const id = useId();
  const inputId = `${id}-input`;
  const listboxId = `${id}-listbox`;
  const optionId = (index: number) => `${id}-option-${index}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const [rawQuery, setRawQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  // Enter pressed before the results for the current query arrived.
  const [pendingEnter, setPendingEnter] = useState(false);
  // A station chosen by a pending Enter, opened by the effect below.
  const [chosen, setChosen] = useState<string | null>(null);

  const search = useStationSearch(rawQuery);
  const { query, searchedQuery, retry } = search;
  const searchable = canSearch(query);

  useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus() }), []);

  // Focus straight away with a mouse or trackpad, but don't pop up a touch keyboard unasked.
  useEffect(() => {
    if (hasFinePointer()) {
      inputRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    if (chosen !== null) {
      void navigate(stationUrl(chosen));
    }
  }, [chosen, navigate]);

  const shown =
    search.status === 'success'
      ? search.results
      : search.status === 'loading'
        ? search.previous
        : null;
  const suggestions = shown?.suggestions ?? [];
  // Results for exactly what is in the box now, not for what was typed a moment ago.
  const upToDate = searchedQuery.toLowerCase() === query.toLowerCase();
  const currentResults = search.status === 'success' && upToDate ? search.results : null;

  // Enter with no suggestion highlighted: one result opens, several highlight the first.
  const enterOn = (results: SearchResults, choose: (reference: string) => void) => {
    const [first] = results.suggestions;
    if (results.suggestions.length === 1 && first) {
      choose(first.reference);
    } else if (results.suggestions.length > 1) {
      setOpen(true);
      setActiveIndex(0);
    }
  };

  // New results clear the highlight, then settle a pending Enter (React's "previous render" pattern).
  const [seenResults, setSeenResults] = useState(shown);
  if (shown !== seenResults) {
    setSeenResults(shown);
    setActiveIndex(-1);
  }
  if (pendingEnter) {
    if (currentResults) {
      setPendingEnter(false);
      enterOn(currentResults, setChosen);
    } else if (!searchable || (search.status === 'error' && upToDate)) {
      setPendingEnter(false);
    }
  }

  // The live region speaks only when a search settles, not on every key press.
  const settledMessage = !searchable
    ? ''
    : search.status === 'success'
      ? resultsMessage(search.results)
      : search.status === 'error'
        ? "Search isn't available"
        : null;
  const [announcement, setAnnouncement] = useState('');
  if (settledMessage !== null && settledMessage !== announcement) {
    setAnnouncement(settledMessage);
  }

  const content =
    search.status === 'error'
      ? 'error'
      : suggestions.length > 0
        ? 'list'
        : search.status === 'success'
          ? 'none'
          : null;
  const expanded = open && searchable && content !== null;
  const listShown = expanded && content === 'list';
  const activeId = listShown && activeIndex >= 0 ? optionId(activeIndex) : undefined;

  useEffect(() => {
    if (activeId) {
      // Optional call: jsdom has no scrollIntoView.
      document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [activeId]);

  const go = (suggestion: StationSuggestion) => void navigate(stationUrl(suggestion.reference));

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const count = suggestions.length;
    switch (event.key) {
      case 'ArrowDown':
        if (listShown) {
          event.preventDefault();
          setActiveIndex((index) => (index + 1) % count);
        } else if (!expanded && searchable) {
          event.preventDefault();
          setOpen(true);
        }
        break;
      case 'ArrowUp':
        if (listShown) {
          event.preventDefault();
          setActiveIndex((index) => (index <= 0 ? count - 1 : index - 1));
        }
        break;
      case 'Enter': {
        if (!searchable) {
          break;
        }
        event.preventDefault();
        const active = listShown ? suggestions[activeIndex] : undefined;
        if (active) {
          go(active);
        } else if (currentResults) {
          enterOn(currentResults, (reference) => void navigate(stationUrl(reference)));
        } else {
          setPendingEnter(true);
        }
        break;
      }
      case 'Escape':
        event.preventDefault();
        if (expanded) {
          setOpen(false);
          setActiveIndex(-1);
        } else {
          setRawQuery('');
        }
        break;
    }
  };

  const clear = () => {
    setRawQuery('');
    setOpen(false);
    setActiveIndex(-1);
    setPendingEnter(false);
    inputRef.current?.focus();
  };

  const terms = queryTerms(query);

  return (
    <div className="station-search" role="search">
      <VisuallyHidden as="label" htmlFor={inputId}>
        Search stations
      </VisuallyHidden>
      <div className={`station-search__field${expanded ? ' station-search__field--open' : ''}`}>
        <FiSearch className="station-search__icon" aria-hidden="true" />
        <input
          ref={inputRef}
          id={inputId}
          className="station-search__input"
          type="text"
          role="combobox"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Search by station, river, town or reference"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listboxId}
          aria-activedescendant={activeId}
          value={rawQuery}
          onChange={(event) => {
            setRawQuery(event.target.value);
            setOpen(true);
            setActiveIndex(-1);
            setPendingEnter(false);
          }}
          onKeyDown={onKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            setPendingEnter(false);
          }}
        />
        {search.status === 'loading' && search.slow && (
          <span className="station-search__spinner" aria-hidden="true" />
        )}
        {rawQuery !== '' && (
          <button
            type="button"
            className="station-search__clear"
            aria-label="Clear search"
            onClick={clear}
          >
            <FiX aria-hidden="true" />
          </button>
        )}
      </div>
      <div
        className="station-search__panel"
        hidden={!expanded}
        // Keeps focus in the input, so a click on a row isn't lost to the blur closing the panel.
        onMouseDown={(event) => event.preventDefault()}
      >
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Stations"
          className="station-search__list"
          hidden={!listShown}
        >
          {listShown &&
            suggestions.map((suggestion, index) => (
              <li
                key={suggestion.reference}
                id={optionId(index)}
                role="option"
                aria-selected={index === activeIndex}
                className={`suggestion${index === activeIndex ? ' suggestion--active' : ''}`}
                onClick={() => go(suggestion)}
              >
                <SuggestionRow suggestion={suggestion} terms={terms} />
              </li>
            ))}
        </ul>
        {listShown && shown && shown.total > suggestions.length && (
          <p className="station-search__more">
            Showing {suggestions.length} of {shown.total}. Keep typing to narrow it down.
          </p>
        )}
        {expanded && content === 'none' && (
          <p className="station-search__status">
            No stations match “{searchedQuery}”. <Link to="/map">Browse the map</Link> instead.
          </p>
        )}
        {expanded && content === 'error' && (
          <div className="station-search__status station-search__error">
            <span>{UNAVAILABLE}</span>
            <button type="button" className="station-search__retry" onClick={retry}>
              Try again
            </button>
          </div>
        )}
      </div>
      <VisuallyHidden aria-live="polite" aria-atomic="true">
        {announcement}
      </VisuallyHidden>
    </div>
  );
});

export default StationSearch;

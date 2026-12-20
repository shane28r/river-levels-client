import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { deferred } from '../../../test/deferred';
import { searchResults, suggestion } from '../../../test/fixtures';
import { httpError } from '../../../test/http';
import { searchStations } from '../../api/searchApi';
import type { SearchResults } from '../../types/search';
import StationSearch, { type StationSearchHandle } from './StationSearch';

vi.mock('../../api/searchApi', () => ({ searchStations: vi.fn() }));

const search = vi.mocked(searchStations);

const wye = suggestion({
  reference: '055002',
  label: 'Ross-on-Wye',
  riverName: 'River Wye',
  town: 'Ross-on-Wye',
});
const hereford = suggestion({
  reference: '055003',
  label: 'Hereford Bridge',
  riverName: 'River Wye',
  town: 'Hereford',
  stationType: 'flow',
});
const builth = suggestion({
  reference: '055004',
  label: 'Builth Wells',
  riverName: 'River Wye',
  town: null,
});

const LocationProbe = () => {
  const location = useLocation();
  return <output data-testid="location">{`${location.pathname}${location.search}`}</output>;
};

const renderSearch = () => {
  const handle = createRef<StationSearchHandle>();
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<StationSearch ref={handle} />} />
        <Route path="*" element={null} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );
  return handle;
};

const location = () => screen.getByTestId('location').textContent;
const input = () => screen.getByRole('combobox', { name: 'Search stations' });
const options = () => screen.queryAllByRole('option');
const optionNames = () =>
  options().map((option) => option.querySelector('.suggestion__name')?.textContent);

/** Lets settled promises and the debounce reach React. */
const settle = () =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(200);
  });

describe('StationSearch', () => {
  const user = () => userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });

  /** Answers every search from a table of queries, or with no matches. */
  const answer = (table: Record<string, SearchResults>) => {
    search.mockImplementation((query) => Promise.resolve(table[query] ?? searchResults(query, [])));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    // Testing Library flushes its own work with a setTimeout, and advances fake timers only when
    // it sees `jest`; without this, every act() waits on a timer that never fires.
    vi.stubGlobal('jest', { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
    search.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe('markup', () => {
    it('is a labelled combobox with the right input attributes', () => {
      renderSearch();
      const box = input();
      expect(screen.getByRole('search')).toBeInTheDocument();
      expect(box).toHaveAttribute('placeholder', 'Search by station, river, town or reference');
      expect(box).toHaveAttribute('maxlength', '100');
      expect(box).toHaveAttribute('inputmode', 'search');
      expect(box).toHaveAttribute('enterkeyhint', 'search');
      expect(box).toHaveAttribute('autocomplete', 'off');
      expect(box).toHaveAttribute('aria-autocomplete', 'list');
      expect(box).toHaveAttribute('aria-expanded', 'false');
      const listbox = screen.getByRole('listbox', { hidden: true });
      expect(box).toHaveAttribute('aria-controls', listbox.id);
      expect(box).not.toHaveAttribute('aria-activedescendant');
      expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
    });
  });

  describe('suggestions', () => {
    it('shows rows with name, river and town, reference, icon and highlights', async () => {
      answer({ 'wye ross': searchResults('wye ross', [wye, builth]) });
      renderSearch();
      await user().type(input(), 'wye ross');
      await settle();
      expect(input()).toHaveAttribute('aria-expanded', 'true');
      expect(optionNames()).toEqual(['Ross-on-Wye', 'Builth Wells']);
      const [first, second] = options();
      expect(first).toHaveTextContent('River Wye · Ross-on-Wye');
      expect(first).toHaveTextContent('055002');
      expect(first?.querySelector('img')).toHaveAttribute('src', expect.stringContaining('data:'));
      const marks = Array.from(first?.querySelectorAll('mark') ?? []).map((m) => m.textContent);
      expect(marks).toEqual(['Ross', 'Wye', 'Wye', 'Ross', 'Wye']);
      // A station without a town shows only its river.
      expect(second).toHaveTextContent('River Wye');
      expect(second).not.toHaveTextContent('·');
      expect(screen.queryByText(/Showing/)).not.toBeInTheDocument();
    });

    it('sends nothing for one character, and hides suggestions at once below two', async () => {
      answer({ wy: searchResults('wy', [wye]) });
      renderSearch();
      const u = user();
      await u.type(input(), 'w');
      await settle();
      expect(search).not.toHaveBeenCalled();
      await u.type(input(), 'y');
      await settle();
      expect(options()).toHaveLength(1);
      await u.type(input(), '{Backspace}');
      expect(options()).toHaveLength(0);
      expect(input()).toHaveAttribute('aria-expanded', 'false');
    });

    it('sends one request for a burst of typing', async () => {
      answer({});
      renderSearch();
      await user().type(input(), 'thames');
      await settle();
      expect(search).toHaveBeenCalledTimes(1);
      expect(search).toHaveBeenCalledWith('thames', expect.any(AbortSignal));
    });

    it('notes when more stations match than are shown', async () => {
      answer({ river: searchResults('river', [wye, hereford], 42) });
      renderSearch();
      await user().type(input(), 'river');
      await settle();
      expect(screen.getByText('Showing 2 of 42. Keep typing to narrow it down.')).toBeVisible();
    });

    it('styles the reference strongly when the reference matched', async () => {
      answer({ '0550': searchResults('0550', [{ ...wye, matchedOn: 'reference' }]) });
      renderSearch();
      await user().type(input(), '0550');
      await settle();
      const reference = options()[0]?.querySelector('.suggestion__reference');
      expect(reference).toHaveClass('suggestion__reference--matched');
      expect(reference?.querySelector('mark')).toHaveTextContent('0550');
    });

    it('keeps the previous rows while the next search loads, and shows a spinner when slow', async () => {
      const later = deferred<SearchResults>();
      search
        .mockResolvedValueOnce(searchResults('wy', [wye, hereford]))
        .mockReturnValueOnce(later.promise);
      renderSearch();
      const u = user();
      await u.type(input(), 'wy');
      await settle();
      await u.type(input(), 'e');
      await settle();
      expect(optionNames()).toEqual(['Ross-on-Wye', 'Hereford Bridge']);
      const spinner = () => document.querySelector('.station-search__spinner');
      expect(spinner()).toBeNull();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(400);
      });
      expect(spinner()).not.toBeNull();
      await act(async () => {
        later.resolve(searchResults('wye', [hereford]));
        await Promise.resolve();
      });
      expect(optionNames()).toEqual(['Hereford Bridge']);
      expect(spinner()).toBeNull();
    });

    it('ignores a superseded search', async () => {
      const first = deferred<SearchResults>();
      const second = deferred<SearchResults>();
      search.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
      renderSearch();
      const u = user();
      await u.type(input(), 'wy');
      await settle();
      await u.type(input(), 'e');
      await settle();
      expect(search.mock.calls[0]?.[1].aborted).toBe(true);
      await act(async () => {
        first.resolve(searchResults('wy', [wye]));
        second.resolve(searchResults('wye', [hereford]));
        await Promise.resolve();
      });
      expect(optionNames()).toEqual(['Hereford Bridge']);
    });
  });

  describe('no matches and errors', () => {
    it('says nothing matches and links to the map', async () => {
      answer({});
      renderSearch();
      await user().type(input(), 'zzz');
      await settle();
      expect(screen.getByText(/No stations match “zzz”/)).toBeVisible();
      expect(screen.getByRole('link', { name: 'Browse the map' })).toHaveAttribute('href', '/map');
      expect(screen.getByRole('listbox', { hidden: true })).not.toBeVisible();
    });

    it('shows an error with Try again, which searches again', async () => {
      search
        .mockRejectedValueOnce(httpError(503))
        .mockResolvedValueOnce(searchResults('wye', [wye]));
      renderSearch();
      const u = user();
      await u.type(input(), 'wye');
      await settle();
      expect(screen.getByText("Search isn't available right now.")).toBeVisible();
      await u.click(screen.getByRole('button', { name: 'Try again' }));
      await settle();
      expect(search).toHaveBeenCalledTimes(2);
      expect(optionNames()).toEqual(['Ross-on-Wye']);
      expect(input()).toHaveFocus();
    });

    it('shows the same message for a 4xx and does not retry by itself', async () => {
      search.mockRejectedValue(httpError(422));
      renderSearch();
      await user().type(input(), 'wye');
      await settle();
      await settle();
      expect(screen.getByText("Search isn't available right now.")).toBeVisible();
      expect(search).toHaveBeenCalledTimes(1);
    });
  });

  describe('keyboard', () => {
    const showThree = async () => {
      answer({ wye: searchResults('wye', [wye, hereford, builth]) });
      renderSearch();
      const u = user();
      await u.type(input(), 'wye');
      await settle();
      return u;
    };

    it('moves the highlight with Down and Up, wrapping at both ends', async () => {
      const u = await showThree();
      const active = () => input().getAttribute('aria-activedescendant');
      const ids = options().map((option) => option.id);
      await u.keyboard('{ArrowDown}');
      expect(active()).toBe(ids[0]);
      expect(options()[0]).toHaveAttribute('aria-selected', 'true');
      expect(options()[0]).toHaveClass('suggestion--active');
      await u.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
      expect(active()).toBe(ids[0]);
      await u.keyboard('{ArrowUp}');
      expect(active()).toBe(ids[2]);
      await u.keyboard('{ArrowUp}');
      expect(active()).toBe(ids[1]);
      expect(input()).toHaveFocus();
    });

    it('scrolls the highlighted row into view where the browser can', async () => {
      const scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      const u = await showThree();
      await u.keyboard('{ArrowDown}');
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
      // @ts-expect-error -- jsdom has none; put it back as it was.
      delete Element.prototype.scrollIntoView;
    });

    it('opens the highlighted station with Enter', async () => {
      const u = await showThree();
      await u.keyboard('{ArrowDown}{ArrowDown}{Enter}');
      expect(location()).toBe('/station?ref=055003');
    });

    it('highlights the first of several results on Enter, staying on the page', async () => {
      const u = await showThree();
      await u.keyboard('{Enter}');
      expect(location()).toBe('/');
      expect(input()).toHaveAttribute('aria-activedescendant', options()[0]?.id);
    });

    it('opens the only result on Enter', async () => {
      answer({ ross: searchResults('ross', [wye]) });
      renderSearch();
      await user().type(input(), 'ross{Enter}');
      await settle();
      expect(location()).toBe('/station?ref=055002');
    });

    it('opens the only result of a search still on its way when Enter was pressed', async () => {
      const later = deferred<SearchResults>();
      search.mockReturnValue(later.promise);
      renderSearch();
      await user().type(input(), 'ross{Enter}');
      expect(location()).toBe('/');
      await settle();
      await act(async () => {
        later.resolve(searchResults('ross', [wye]));
        await Promise.resolve();
      });
      expect(location()).toBe('/station?ref=055002');
    });

    it('acts on the new results, not the stale ones, after typing ahead', async () => {
      answer({ wy: searchResults('wy', [wye]), wye: searchResults('wye', [wye, hereford]) });
      renderSearch();
      const u = user();
      await u.type(input(), 'wy');
      await settle();
      await u.type(input(), 'e{Enter}');
      expect(location()).toBe('/');
      await settle();
      expect(location()).toBe('/');
      expect(input()).toHaveAttribute('aria-activedescendant', options()[0]?.id);
    });

    it('drops a pending Enter when the search fails or nothing matches', async () => {
      search.mockRejectedValueOnce(httpError(503));
      answer({});
      search.mockRejectedValueOnce(httpError(503));
      renderSearch();
      const u = user();
      await u.type(input(), 'wye{Enter}');
      await settle();
      expect(screen.getByText("Search isn't available right now.")).toBeVisible();
      await u.clear(input());
      await u.type(input(), 'zzz{Enter}');
      await settle();
      expect(location()).toBe('/');
      await u.keyboard('{Enter}');
      expect(location()).toBe('/');
    });

    it('ignores Enter and Up for a query too short to search', async () => {
      renderSearch();
      const u = user();
      await u.type(input(), 'w{Enter}{ArrowUp}{ArrowDown}');
      await settle();
      expect(search).not.toHaveBeenCalled();
      expect(location()).toBe('/');
    });

    it('closes with Escape, keeping the query, then clears it with a second Escape', async () => {
      const u = await showThree();
      await u.keyboard('{ArrowDown}{Escape}');
      expect(input()).toHaveAttribute('aria-expanded', 'false');
      expect(input()).not.toHaveAttribute('aria-activedescendant');
      expect(input()).toHaveValue('wye');
      await u.keyboard('{ArrowDown}');
      expect(input()).toHaveAttribute('aria-expanded', 'true');
      await u.keyboard('{Escape}{Escape}');
      expect(input()).toHaveValue('');
    });

    it('closes when focus leaves and reopens when it comes back', async () => {
      const u = await showThree();
      await u.tab();
      expect(input()).not.toHaveFocus();
      expect(input()).toHaveAttribute('aria-expanded', 'false');
      await u.click(input());
      expect(input()).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('pointer', () => {
    it('opens a station on click, without losing focus first', async () => {
      answer({ wye: searchResults('wye', [wye, hereford]) });
      renderSearch();
      const u = user();
      await u.type(input(), 'wye');
      await settle();
      await u.click(within(options()[1] as HTMLElement).getByText('Hereford Bridge'));
      expect(location()).toBe('/station?ref=055003');
    });

    it('clears the query with the clear button and keeps focus', async () => {
      answer({ wye: searchResults('wye', [wye]) });
      renderSearch();
      const u = user();
      await u.type(input(), 'wye');
      await settle();
      await u.click(screen.getByRole('button', { name: 'Clear search' }));
      expect(input()).toHaveValue('');
      expect(input()).toHaveFocus();
      expect(options()).toHaveLength(0);
      expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
    });
  });

  describe('screen readers', () => {
    const live = () => document.querySelector('[aria-live="polite"]');

    it('announces results once they settle, and clears below two characters', async () => {
      const later = deferred<SearchResults>();
      search
        .mockResolvedValueOnce(searchResults('river', [wye, hereford], 42))
        .mockReturnValueOnce(later.promise);
      renderSearch();
      const u = user();
      await u.type(input(), 'river');
      await settle();
      expect(live()).toHaveTextContent('42 stations found, showing 2');
      await u.type(input(), ' w');
      await settle();
      // Still the last settled message while the next search loads.
      expect(live()).toHaveTextContent('42 stations found, showing 2');
      await act(async () => {
        later.reject(httpError(503));
        await Promise.resolve();
      });
      expect(live()).toHaveTextContent("Search isn't available");
      await u.clear(input());
      expect(live()).toHaveTextContent('');
    });
  });

  describe('focus', () => {
    it('focuses itself with a fine pointer', () => {
      vi.stubGlobal('matchMedia', () => ({ matches: true }));
      renderSearch();
      expect(input()).toHaveFocus();
    });

    it('does not focus itself on a touch screen', () => {
      vi.stubGlobal('matchMedia', () => ({ matches: false }));
      renderSearch();
      expect(input()).not.toHaveFocus();
    });

    it('can be focused through its handle', () => {
      vi.stubGlobal('matchMedia', () => ({ matches: false }));
      const handle = renderSearch();
      act(() => handle.current?.focus());
      expect(input()).toHaveFocus();
    });
  });
});

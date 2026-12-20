import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import HomePage from './HomePage';

vi.mock('../../api/searchApi', () => ({ searchStations: vi.fn() }));

const renderHome = () =>
  render(
    <MemoryRouter>
      <HomePage />
      <input aria-label="Other field" />
      <div contentEditable aria-label="Editor" />
    </MemoryRouter>,
  );

const searchBox = () => screen.getByRole('combobox', { name: 'Search stations' });

describe('HomePage', () => {
  beforeEach(() => {
    // jsdom reports a fine pointer; start from a touch screen so autofocus stays out of the way.
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('leads with the search box and keeps the map link', () => {
    renderHome();
    expect(screen.getByRole('heading', { name: 'Find a river level station' })).toBeInTheDocument();
    expect(searchBox()).toBeInTheDocument();
    const mapLinks = screen.getAllByRole('link', { name: /map/ });
    expect(mapLinks.map((link) => link.getAttribute('href'))).toContain('/map');
    expect(screen.getByText(/browse the map/)).toBeInTheDocument();
  });

  it('shows no / hint, since the box already has focus with a mouse', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    renderHome();
    expect(screen.queryByText(/Press/)).not.toBeInTheDocument();
    expect(screen.getByText(/Or/)).toHaveTextContent('Or browse the map');
  });

  it('focuses the search box when / is pressed outside a text field', () => {
    renderHome();
    expect(searchBox()).not.toHaveFocus();
    const event = new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(searchBox()).toHaveFocus();
    expect(event.defaultPrevented).toBe(true);
  });

  it('ignores / inside another field or the editor', () => {
    renderHome();
    const other = screen.getByRole('textbox', { name: 'Other field' });
    other.focus();
    fireEvent.keyDown(other, { key: '/' });
    expect(other).toHaveFocus();
    fireEvent.keyDown(screen.getByLabelText('Editor'), { key: '/' });
    expect(searchBox()).not.toHaveFocus();
  });

  it.each(['ctrlKey', 'metaKey', 'altKey'])('ignores / with %s held', (modifier) => {
    renderHome();
    fireEvent.keyDown(document.body, { key: '/', [modifier]: true });
    expect(searchBox()).not.toHaveFocus();
  });

  it('ignores other keys, and stops listening once gone', () => {
    const { unmount } = renderHome();
    fireEvent.keyDown(document.body, { key: 'a' });
    expect(searchBox()).not.toHaveFocus();
    const remove = vi.spyOn(document, 'removeEventListener');
    unmount();
    expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function));
  });
});

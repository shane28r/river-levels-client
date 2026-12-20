import { render, screen } from '@testing-library/react';
import * as stationApi from './api/stationApi';
import App from './App';

vi.mock('./components/station-map/StationMap', () => ({ default: () => <div>station map</div> }));

describe('App', () => {
  it.each([
    ['/', 'Find a river level station'],
    ['/about', 'About River Levels'],
  ])('renders %s', (path, heading) => {
    window.history.pushState({}, '', path);
    render(<App />);
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('renders the map page', async () => {
    window.history.pushState({}, '', '/map');
    render(<App />);
    expect(await screen.findByText('station map')).toBeInTheDocument();
  });

  it('renders the station page', () => {
    vi.spyOn(stationApi, 'getStation');
    window.history.pushState({}, '', '/station');
    render(<App />);
    expect(screen.getByText(/to see its readings/)).toBeInTheDocument();
  });

  it('links to every page from the banner, but not to an empty station page', () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'));
    expect(links).toEqual(expect.arrayContaining(['/', '/map', '/about']));
    expect(links).not.toContain('/station');
  });
});

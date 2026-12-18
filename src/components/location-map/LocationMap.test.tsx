import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import LocationMap from './LocationMap';

// WebGL doesn't run in jsdom, so the map is a plain element that records its props.
vi.mock('@vis.gl/react-maplibre', () => ({
  Map: ({ children, interactive }: { children: ReactNode; interactive: boolean }) => (
    <div data-testid="map" data-interactive={String(interactive)}>
      {children}
    </div>
  ),
  Marker: ({ children }: { children: ReactNode }) => <div data-testid="marker">{children}</div>,
}));

describe('LocationMap', () => {
  const renderMap = () =>
    render(
      <MemoryRouter>
        <LocationMap lat={52.79} lon={-2.03} label="Milford" type="level" />
      </MemoryRouter>,
    );

  it('links to the full map at the station, saying so', () => {
    renderMap();
    const link = screen.getByRole('link', { name: 'Show Milford on the full map' });
    expect(link).toHaveAttribute('href', '/map?lat=52.79&lon=-2.03');
    expect(screen.getByText('Show on the full map')).toBeInTheDocument();
  });

  it('is a fixed map with a marker showing the station type', () => {
    renderMap();
    expect(screen.getByTestId('map')).toHaveAttribute('data-interactive', 'false');
    expect(screen.getByTestId('marker').querySelector('img')?.getAttribute('src')).toMatch(
      /^data:image\/svg\+xml,/,
    );
  });
});

import { httpError } from '../../../test/http';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { milford } from '../../../test/fixtures';
import * as stationApi from '../../api/stationApi';
import StationPage from './StationPage';

vi.mock('../../components/current-readings-graph/CurrentReadingsGraph', () => ({
  default: () => <div>current readings graph</div>,
}));
vi.mock('../../components/daily-readings-graph/DailyReadingsGraph', () => ({
  default: () => <div>daily readings graph</div>,
}));
vi.mock('../../components/location-map/LocationMap', () => ({
  default: ({ lat, lon, type }: { lat: number; lon: number; type: string }) => (
    <div>
      location map {lat}, {lon} ({type})
    </div>
  ),
}));

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <StationPage />
    </MemoryRouter>,
  );

describe('StationPage', () => {
  it('asks for a station when there is no ref, without a request', () => {
    const getStation = vi.spyOn(stationApi, 'getStation');
    renderAt('/station');
    expect(screen.getByRole('link', { name: 'map' })).toHaveAttribute('href', '/map');
    expect(getStation).not.toHaveBeenCalled();
  });

  it('shows the station and both graphs', async () => {
    const getStation = vi.spyOn(stationApi, 'getStation').mockResolvedValue(milford);
    renderAt('/station?ref=e%201');
    expect(await screen.findByRole('heading', { name: 'Milford' })).toBeInTheDocument();
    expect(screen.getByText('current readings graph')).toBeInTheDocument();
    expect(screen.getByText('daily readings graph')).toBeInTheDocument();
    expect(getStation).toHaveBeenCalledWith('e 1', expect.any(AbortSignal));
  });

  it('shows a location map for a station with a location', async () => {
    vi.spyOn(stationApi, 'getStation').mockResolvedValue(milford);
    renderAt('/station?ref=E1');
    expect(await screen.findByText('location map 52.79, -2.03 (level)')).toBeInTheDocument();
  });

  it('shows no location map for a station without one', async () => {
    vi.spyOn(stationApi, 'getStation').mockResolvedValue({ ...milford, location: null });
    renderAt('/station?ref=E1');
    expect(await screen.findByRole('heading', { name: 'Milford' })).toBeInTheDocument();
    expect(screen.queryByText(/location map/)).not.toBeInTheDocument();
  });

  it('says when a station has no measures', async () => {
    vi.spyOn(stationApi, 'getStation').mockResolvedValue({ ...milford, measures: [] });
    renderAt('/station?ref=E1');
    expect(await screen.findByText('This station has no measures to show.')).toBeInTheDocument();
    expect(screen.queryByText('daily readings graph')).not.toBeInTheDocument();
  });

  it('says a missing station was not found, without Retry', async () => {
    vi.spyOn(stationApi, 'getStation').mockRejectedValue(httpError(404));
    renderAt('/station?ref=NOPE');
    expect(await screen.findByText('Station not found.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });

  it('offers Retry when the service is unavailable', async () => {
    vi.spyOn(stationApi, 'getStation').mockRejectedValue(httpError(503));
    renderAt('/station?ref=E1');
    expect(
      await screen.findByText("Couldn't reach the River Levels service. Try again."),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});

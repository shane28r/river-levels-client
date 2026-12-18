import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { milford, stage } from '../../../test/fixtures';
import StationDetails from './StationDetails';

const renderDetails = (station = milford) =>
  render(
    <MemoryRouter>
      <StationDetails station={station} measure={stage} />
    </MemoryRouter>,
  );

describe('StationDetails', () => {
  it('shows every known field', () => {
    renderDetails();
    for (const value of ['E1', 'River Sow', 'West Midlands', 'Midlands', '0.1 m to 1.2 m']) {
      expect(screen.getByText(value)).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: 'Show on map' })).toHaveAttribute(
      'href',
      '/map?lat=52.79&lon=-2.03',
    );
  });

  it('hides fields with no value', () => {
    renderDetails({
      ...milford,
      town: null,
      riverName: null,
      eaArea: null,
      eaRegion: null,
      location: null,
      typicalRange: null,
    });
    const labels = screen.getAllByRole('rowheader').map((cell) => cell.textContent);
    expect(labels).toEqual(['Reference', 'Name']);
  });

  it('shows an unknown end of the typical range as a question mark', () => {
    renderDetails({ ...milford, typicalRange: { low: null, high: 1.2 } });
    expect(screen.getByText('? to 1.2 m')).toBeInTheDocument();
  });
});

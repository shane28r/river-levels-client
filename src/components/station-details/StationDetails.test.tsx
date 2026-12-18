import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { milford, stage } from '../../../test/fixtures';
import StationDetails from './StationDetails';

const renderDetails = (station = milford, measure = stage) =>
  render(
    <MemoryRouter>
      <StationDetails station={station} measure={measure} />
    </MemoryRouter>,
  );

describe('StationDetails', () => {
  it('shows every known field', () => {
    renderDetails();
    for (const value of ['E1', 'River Sow', 'West Midlands', 'Midlands', '0.1 m to 1.2 m']) {
      expect(screen.getByText(value)).toBeInTheDocument();
    }
    expect(screen.getByText('52.79, -2.03')).toBeInTheDocument();
    // The location map on the station page links to the full map instead.
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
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

  it('shows a datum unit as plain metres', () => {
    renderDetails(milford, { ...stage, unit: 'mASD' });
    expect(screen.getByText('0.1 m to 1.2 m')).toBeInTheDocument();
  });

  it('shows plain numbers when the unit is unknown', () => {
    renderDetails(milford, { ...stage, unit: null });
    expect(screen.getByText('0.1 to 1.2')).toBeInTheDocument();
  });
});

import { networkError } from '../../../test/http';
import { fireEvent, render, screen } from '@testing-library/react';
import { stage } from '../../../test/fixtures';
import * as stationApi from '../../api/stationApi';
import DailyReadingsGraph from './DailyReadingsGraph';

vi.mock('react-google-charts', () => ({
  Chart: ({ options }: { options: { vAxis: { title: string } } }) => (
    <div>chart: {options.vAxis.title}</div>
  ),
}));

const TODAY = new Date('2026-12-18T10:00:00Z');

describe('DailyReadingsGraph', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: TODAY, toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('asks for the latest window and labels the axis with the unit', async () => {
    const get = vi
      .spyOn(stationApi, 'getDailyReadings')
      .mockResolvedValue([{ date: '2026-12-01', maxValue: 1 }]);
    render(<DailyReadingsGraph reference="E1" measure={stage} />);
    expect(await screen.findByText('chart: Daily maximum (m)')).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith(
      'E1',
      stage.id,
      { start: '2026-01-01', end: '2026-12-18' },
      expect.any(AbortSignal),
    );
  });

  it('leaves the unit out when it is unknown', async () => {
    vi.spyOn(stationApi, 'getDailyReadings').mockResolvedValue([
      { date: '2026-12-01', maxValue: 1 },
    ]);
    render(<DailyReadingsGraph reference="E1" measure={{ ...stage, unit: null }} />);
    expect(await screen.findByText('chart: Daily maximum')).toBeInTheDocument();
  });

  it('allows the same months while loading, after an error and after success', async () => {
    const get = vi
      .spyOn(stationApi, 'getDailyReadings')
      .mockReturnValueOnce(new Promise(() => undefined))
      .mockRejectedValueOnce(networkError())
      .mockResolvedValue([{ date: '2025-12-01', maxValue: 1 }]);
    render(<DailyReadingsGraph reference="E1" measure={stage} />);

    const next = screen.getByRole('button', { name: 'Next month' });
    const previous = screen.getByRole('button', { name: 'Previous month' });

    // Loading, at the latest start.
    expect(next).toBeDisabled();
    expect(previous).toBeEnabled();

    // An error, one month back.
    fireEvent.click(previous);
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(next).toBeEnabled();

    // Success, back at the latest start.
    fireEvent.click(next);
    expect(await screen.findByText('chart: Daily maximum (m)')).toBeInTheDocument();
    expect(next).toBeDisabled();
    expect(get).toHaveBeenCalledTimes(3);
  });

  it('says when there are no readings', async () => {
    vi.spyOn(stationApi, 'getDailyReadings').mockResolvedValue([]);
    render(<DailyReadingsGraph reference="E1" measure={stage} />);
    expect(await screen.findByText('No readings for this period.')).toBeInTheDocument();
  });

  it.each([
    ['mASD', 'River level (m)', "Measured from the gauge's own zero point"],
    ['mAOD', 'River level above sea level (m)', 'Measured above Ordnance Datum'],
  ])('explains %s in plain English', async (unit, title, note) => {
    vi.spyOn(stationApi, 'getDailyReadings').mockResolvedValue([
      { date: '2026-12-01', maxValue: 1 },
    ]);
    render(<DailyReadingsGraph reference="E1" measure={{ ...stage, unit }} />);
    expect(await screen.findByText(`chart: ${title}`)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(note))).toBeInTheDocument();
  });
});

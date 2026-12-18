import { render, screen } from '@testing-library/react';
import { stage } from '../../../test/fixtures';
import { networkError } from '../../../test/http';
import * as floodApi from '../../api/floodApi';
import CurrentReadingsGraph from './CurrentReadingsGraph';

vi.mock('react-google-charts', () => ({
  Chart: ({ options }: { options: { vAxis: { title: string } } }) => (
    <div>chart: {options.vAxis.title}</div>
  ),
}));

describe('CurrentReadingsGraph', () => {
  it("asks for the measure's last 48 hours and labels the axis with its unit", async () => {
    const get = vi
      .spyOn(floodApi, 'getRecentReadings')
      .mockResolvedValue([{ dateTime: '2026-12-18T09:00:00Z', value: 0.4 }]);
    render(<CurrentReadingsGraph measure={stage} />);
    expect(await screen.findByText('chart: Reading (m)')).toBeInTheDocument();
    const since = get.mock.calls[0]?.[1];
    expect(get).toHaveBeenCalledWith(stage.id, expect.any(Date), expect.any(AbortSignal));
    expect(Date.now() - (since?.getTime() ?? 0)).toBeCloseTo(48 * 60 * 60 * 1000, -4);
  });

  it('says when there are no readings', async () => {
    vi.spyOn(floodApi, 'getRecentReadings').mockResolvedValue([]);
    render(<CurrentReadingsGraph measure={stage} />);
    expect(await screen.findByText('No readings in the last 48 hours.')).toBeInTheDocument();
  });

  it('names the Environment Agency when it cannot be reached', async () => {
    vi.spyOn(floodApi, 'getRecentReadings').mockRejectedValue(networkError());
    render(<CurrentReadingsGraph measure={stage} />);
    expect(
      await screen.findByText("Couldn't reach the Environment Agency service. Try again."),
    ).toBeInTheDocument();
  });

  it.each([
    ['mASD', 'River level (m)', "Measured from the gauge's own zero point"],
    ['mAOD', 'River level above sea level (m)', 'Measured above Ordnance Datum'],
  ])('explains %s in plain English', async (unit, title, note) => {
    vi.spyOn(floodApi, 'getRecentReadings').mockResolvedValue([
      { dateTime: '2026-12-18T09:00:00Z', value: 0.4 },
    ]);
    render(<CurrentReadingsGraph measure={{ ...stage, unit }} />);
    expect(await screen.findByText(`chart: ${title}`)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(note))).toBeInTheDocument();
  });

  it('adds no note for a plain unit', async () => {
    vi.spyOn(floodApi, 'getRecentReadings').mockResolvedValue([
      { dateTime: '2026-12-18T09:00:00Z', value: 0.4 },
    ]);
    const { container } = render(<CurrentReadingsGraph measure={stage} />);
    expect(await screen.findByText('chart: Reading (m)')).toBeInTheDocument();
    expect(container.querySelector('.graph-note')).toBeNull();
  });
});

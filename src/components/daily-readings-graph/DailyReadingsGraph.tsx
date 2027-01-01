import { useCallback, useMemo, useState } from 'react';
import { Chart } from 'react-google-charts';
import { problemMessage } from '../../api/errors';
import { getDailyReadings } from '../../api/stationApi';
import { useApiRequest } from '../../hooks/useApiRequest';
import { PLOT_MARGINS, valueAxisTitle } from '../../lib/axis';
import {
  EARLIEST_START,
  canShift,
  latestStart,
  monthStartOf,
  shiftMonths,
  windowFrom,
} from '../../lib/dateWindow';
import type { Measure } from '../../types/station';
import ErrorMessage from '../common/ErrorMessage';
import LoadingSpinner from '../common/LoadingSpinner';
import UnitNote from '../common/UnitNote';
import MonthSelector from './MonthSelector';
import './DailyReadingsGraph.css';

interface DailyReadingsGraphProps {
  reference: string;
  measure: Measure;
}

/** Daily maxima of one measure over a 12-month window the user can move. */
const DailyReadingsGraph = ({ reference, measure }: DailyReadingsGraphProps) => {
  const [today] = useState(() => new Date());
  const [start, setStart] = useState(() => latestStart(today));

  const request = useCallback(
    (signal: AbortSignal) =>
      getDailyReadings(reference, measure.id, windowFrom(start, today), signal),
    [reference, measure.id, start, today],
  );
  const readings = useApiRequest(`${reference}|${measure.id}|${start}`, request);

  const options = useMemo(
    () => ({
      hAxis: { format: 'MMM yy' },
      vAxis: { title: valueAxisTitle('Daily maximum', measure.unit) },
      legend: 'none',
      chartArea: { ...PLOT_MARGINS, height: '85%' },
      series: { 0: { color: '#7e57c2' } },
    }),
    [measure.unit],
  );

  let body: React.ReactNode;
  if (readings.status === 'idle' || readings.status === 'loading') {
    body = <LoadingSpinner />;
  } else if (readings.status === 'error') {
    body = (
      <ErrorMessage
        message={problemMessage(readings.problem, 'Readings', 'the River Levels service')}
        onRetry={readings.retry}
      />
    );
  } else if (readings.data.length === 0) {
    body = <p className="graph-message">No readings for this period.</p>;
  } else {
    const data = [
      ['Date', 'Daily maximum'],
      // A UTC day, so it doesn't shift a day in time zones west of UTC.
      ...readings.data.map(({ date, maxValue }) => [new Date(`${date}T00:00:00Z`), maxValue]),
    ];
    body = (
      <>
        <Chart chartType="LineChart" width="100%" height="500px" data={data} options={options} />
        <UnitNote unit={measure.unit} />
      </>
    );
  }

  return (
    <div className="graph-container">
      {body}
      <MonthSelector
        start={start}
        earliest={EARLIEST_START}
        latest={latestStart(today)}
        canGoBack={canShift(start, -1, today)}
        canGoForward={canShift(start, 1, today)}
        onBack={() => setStart(shiftMonths(start, -1, today))}
        onForward={() => setStart(shiftMonths(start, 1, today))}
        onPick={(picked) => setStart(shiftMonths(monthStartOf(picked), 0, today))}
      />
    </div>
  );
};

export default DailyReadingsGraph;

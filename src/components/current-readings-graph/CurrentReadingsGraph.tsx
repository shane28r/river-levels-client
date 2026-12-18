import { subDays } from 'date-fns';
import { useCallback, useMemo } from 'react';
import { Chart } from 'react-google-charts';
import { problemMessage } from '../../api/errors';
import { getRecentReadings } from '../../api/floodApi';
import { useApiRequest } from '../../hooks/useApiRequest';
import { valueAxisTitle } from '../../lib/axis';
import type { Measure } from '../../types/station';
import ErrorMessage from '../common/ErrorMessage';
import LoadingSpinner from '../common/LoadingSpinner';
import './CurrentReadingsGraph.css';

const DAYS = 7;
const EA_SERVICE = 'the Environment Agency service';

interface CurrentReadingsGraphProps {
  measure: Measure;
}

/** The last seven days of one measure, straight from the Environment Agency. */
const CurrentReadingsGraph = ({ measure }: CurrentReadingsGraphProps) => {
  const request = useCallback(
    (signal: AbortSignal) => getRecentReadings(measure.id, subDays(new Date(), DAYS), signal),
    [measure.id],
  );
  const readings = useApiRequest(measure.id, request);

  const options = useMemo(
    () => ({
      hAxis: { format: 'dd/MM HH:mm' },
      vAxis: { title: valueAxisTitle('Reading', measure.unit) },
      legend: 'none',
      chartArea: { width: '85%', height: '80%' },
      series: { 0: { color: '#7e57c2' } },
    }),
    [measure.unit],
  );

  if (readings.status === 'idle' || readings.status === 'loading') {
    return <LoadingSpinner />;
  }
  if (readings.status === 'error') {
    return (
      <ErrorMessage
        message={problemMessage(readings.problem, 'Readings', EA_SERVICE)}
        onRetry={readings.retry}
      />
    );
  }
  if (readings.data.length === 0) {
    return <p className="graph-message">No readings in the last seven days.</p>;
  }

  const data = [
    ['Time', 'Reading'],
    ...readings.data.map(({ dateTime, value }) => [new Date(dateTime), value]),
  ];
  return (
    <div className="graph-container">
      <Chart chartType="LineChart" width="100%" height="400px" data={data} options={options} />
    </div>
  );
};

export default CurrentReadingsGraph;

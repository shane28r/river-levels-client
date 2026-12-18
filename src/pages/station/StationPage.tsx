import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router';
import { problemMessage } from '../../api/errors';
import { selectMeasure } from '../../api/measures';
import { getStation } from '../../api/stationApi';
import ErrorMessage from '../../components/common/ErrorMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import CurrentReadingsGraph from '../../components/current-readings-graph/CurrentReadingsGraph';
import DailyReadingsGraph from '../../components/daily-readings-graph/DailyReadingsGraph';
import StationDetails from '../../components/station-details/StationDetails';
import { useApiRequest } from '../../hooks/useApiRequest';
import './StationPage.css';

const RIVER_LEVELS_SERVICE = 'the River Levels service';

const StationPage = () => {
  const [searchParams] = useSearchParams();
  const reference = searchParams.get('ref') || null;
  const request = useCallback(
    (signal: AbortSignal) => getStation(reference ?? '', signal),
    [reference],
  );
  const station = useApiRequest(reference, request);

  if (reference === null) {
    return (
      <div className="station-page station-page--message">
        <p>
          Choose a station on the <Link to="/map">map</Link> to see its readings.
        </p>
      </div>
    );
  }

  if (station.status === 'idle' || station.status === 'loading') {
    return (
      <div className="station-page station-page--message">
        <LoadingSpinner />
      </div>
    );
  }

  if (station.status === 'error') {
    return (
      <div className="station-page station-page--message">
        <ErrorMessage
          message={problemMessage(station.problem, 'Station', RIVER_LEVELS_SERVICE)}
          onRetry={station.retry}
        />
      </div>
    );
  }

  const details = station.data;
  const measure = selectMeasure(details.measures);

  return (
    <div className="station-page">
      <section className="station-panel">
        <h2>{details.label}</h2>
        <StationDetails station={details} measure={measure} />
      </section>
      {measure ? (
        <>
          <section className="station-panel">
            <h2>Last seven days</h2>
            <CurrentReadingsGraph measure={measure} />
          </section>
          <section className="station-panel station-panel--wide">
            <h2>Daily maximum over 12 months</h2>
            <DailyReadingsGraph reference={details.reference} measure={measure} />
          </section>
        </>
      ) : (
        <section className="station-panel">
          <h2>Readings</h2>
          <p className="station-panel__message">This station has no measures to show.</p>
        </section>
      )}
    </div>
  );
};

export default StationPage;

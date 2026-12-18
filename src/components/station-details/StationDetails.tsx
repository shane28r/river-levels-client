import { Link } from 'react-router';
import type { Measure, StationDetails as Details } from '../../types/station';
import './StationDetails.css';

interface StationDetailsProps {
  station: Details;
  /** The measure the graphs show; its unit labels the typical range. */
  measure: Measure | undefined;
}

const withUnit = (value: number, unit: string | null | undefined) =>
  unit ? `${value} ${unit}` : String(value);

const typicalRangeText = (range: Details['typicalRange'], unit: string | null | undefined) => {
  if (!range || (range.low === null && range.high === null)) {
    return null;
  }
  const low = range.low === null ? '?' : withUnit(range.low, unit);
  const high = range.high === null ? '?' : withUnit(range.high, unit);
  return `${low} to ${high}`;
};

/** A table of what is known about a station. Missing values are left out. */
const StationDetails = ({ station, measure }: StationDetailsProps) => {
  const { location } = station;
  const rows: [string, React.ReactNode][] = [
    ['Reference', station.reference],
    ['Name', station.label],
    ['River', station.riverName],
    ['Town', station.town],
    ['Area', station.eaArea],
    ['Region', station.eaRegion],
    [
      'Location',
      location && (
        <>
          {location.lat}, {location.lon}{' '}
          <Link to={`/map?lat=${location.lat}&lon=${location.lon}`}>Show on map</Link>
        </>
      ),
    ],
    ['Typical range', typicalRangeText(station.typicalRange, measure?.unit)],
  ];

  return (
    <div className="station-details">
      <table>
        <tbody>
          {rows
            .filter(([, value]) => value !== null && value !== '')
            .map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{value}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
};

export default StationDetails;

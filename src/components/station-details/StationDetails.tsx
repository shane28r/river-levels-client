import { unitInfo } from '../../lib/units';
import type { Measure, StationDetails as Details } from '../../types/station';
import './StationDetails.css';

interface StationDetailsProps {
  station: Details;
  /** The measure the graphs show; its unit labels the typical range. */
  measure: Measure | undefined;
}

/** For example "0.1 m to 1.2 m". */
const typicalRangeText = (range: Details['typicalRange'], unit: string | null | undefined) => {
  if (!range || (range.low === null && range.high === null)) {
    return null;
  }
  const info = unitInfo(unit ?? null);
  const withUnit = (value: number | null) => {
    if (value === null) {
      return '?';
    }
    return info ? `${value} ${info.symbol}` : String(value);
  };
  return `${withUnit(range.low)} to ${withUnit(range.high)}`;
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
    ['Location', location && `${location.lat}, ${location.lon}`],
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

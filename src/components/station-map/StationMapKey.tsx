import { STATION_TYPES } from '../../lib/stationTypes';
import './StationMapKey.css';

/** What each station icon means, in the bottom-left corner of the station map. */
const StationMapKey = () => (
  <ul className="station-map-key" aria-label="Key">
    {Object.entries(STATION_TYPES).map(([type, { label, iconUrl }]) => (
      <li key={type}>
        <img src={iconUrl} alt="" width={18} height={18} />
        {label}
      </li>
    ))}
  </ul>
);

export default StationMapKey;

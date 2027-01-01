import { Map, Marker } from '@vis.gl/react-maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Link } from 'react-router';
import { MAP_STYLE_URL, MAP_WORKER_URL, mapLinkFor } from '../../lib/mapView';
import { STATION_TYPES, type StationType } from '../../lib/stationTypes';
import './LocationMap.css';

const LOCATION_ZOOM = 11;

interface LocationMapProps {
  lat: number;
  lon: number;
  /** The station's name, for the link's accessible name. */
  label: string;
  type: StationType;
}

/** A small fixed map of where a station is. Clicking it opens the full map there. */
const LocationMap = ({ lat, lon, label, type }: LocationMapProps) => (
  <div className="location-map">
    <Map
      initialViewState={{ latitude: lat, longitude: lon, zoom: LOCATION_ZOOM }}
      mapStyle={MAP_STYLE_URL}
      workerUrl={MAP_WORKER_URL}
      interactive={false}
      attributionControl={{ compact: true }}
    >
      <Marker latitude={lat} longitude={lon}>
        <img src={STATION_TYPES[type].iconUrl} alt="" width={24} height={24} />
      </Marker>
    </Map>
    <Link
      className="location-map__link"
      to={mapLinkFor(lat, lon)}
      aria-label={`Show ${label} on the full map`}
    >
      <span className="location-map__caption" aria-hidden="true">
        Show on the full map
      </span>
    </Link>
  </div>
);

export default LocationMap;

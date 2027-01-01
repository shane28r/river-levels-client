import type { PickingInfo } from '@deck.gl/core';
import { IconLayer } from '@deck.gl/layers';
import { MapboxOverlay, type MapboxOverlayProps } from '@deck.gl/mapbox';
import { Map, Popup, useControl } from '@vis.gl/react-maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { problemMessage } from '../../api/errors';
import { getStations } from '../../api/stationApi';
import { useApiRequest } from '../../hooks/useApiRequest';
import { useHoverPopup } from '../../hooks/useHoverPopup';
import { MAP_STYLE_URL, MAP_WORKER_URL, STATION_ZOOM } from '../../lib/mapView';
import { stationUrl } from '../../lib/routes';
import { STATION_TYPES, stationTypeOf, type StationType } from '../../lib/stationTypes';
import type { Station } from '../../types/station';
import ErrorMessage from '../common/ErrorMessage';
import StationMapKey from './StationMapKey';
import './StationMap.css';

interface StationPoint {
  reference: string;
  label: string;
  /** Longitude, latitude. */
  position: [number, number];
  type: StationType;
}

const UK_VIEW = { latitude: 54, longitude: -1, zoom: 5 };

/** Icons are drawn at 64 px in the atlas so they stay sharp on high-density screens. */
const ICON_SIZE = 64;

const toPoints = (stations: Station[]): StationPoint[] =>
  stations.map((station) => ({
    reference: station.reference,
    label: station.label,
    position: [station.lon, station.lat],
    type: stationTypeOf(station.measures[0]?.parameter),
  }));

/** A finite number from a query parameter, or undefined. */
const coordinate = (value: string | null): number | undefined => {
  if (value === null || value.trim() === '') {
    return undefined;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};

function DeckGLOverlay(props: MapboxOverlayProps) {
  const overlay = useControl<MapboxOverlay>(() => new MapboxOverlay(props));
  overlay.setProps(props);
  return null;
}

/** Map of every station with a location. Hovering a station shows a link to its page. */
const StationMap = () => {
  const [searchParams] = useSearchParams();
  const [initialView] = useState(() => {
    const latitude = coordinate(searchParams.get('lat'));
    const longitude = coordinate(searchParams.get('lon'));
    return latitude !== undefined && longitude !== undefined
      ? { latitude, longitude, zoom: STATION_ZOOM }
      : UK_VIEW;
  });
  const { item: hovered, hover, popupHandlers } = useHoverPopup<StationPoint>();
  const stations = useApiRequest('stations', getStations);

  const layer = useMemo(
    () =>
      new IconLayer<StationPoint>({
        id: 'stations',
        data: stations.status === 'success' ? toPoints(stations.data) : [],
        getPosition: (point) => point.position,
        getIcon: (point) => ({
          id: point.type,
          url: STATION_TYPES[point.type].iconUrl,
          width: ICON_SIZE,
          height: ICON_SIZE,
          anchorY: ICON_SIZE / 2,
        }),
        // Grows with the map, but stays readable across the UK and small when zoomed in.
        sizeUnits: 'meters',
        getSize: 1500,
        sizeMinPixels: 12,
        sizeMaxPixels: 28,
        pickable: true,
        onHover: (info: PickingInfo<StationPoint>) => hover(info.object ?? null),
      }),
    [stations, hover],
  );

  return (
    <div className="station-map">
      {stations.status === 'error' && (
        <div className="station-map__error">
          <ErrorMessage
            message={problemMessage(stations.problem, 'Stations', 'the River Levels service')}
            onRetry={stations.retry}
          />
        </div>
      )}
      <Map
        initialViewState={initialView}
        mapStyle={MAP_STYLE_URL}
        workerUrl={MAP_WORKER_URL}
        cursor={hovered ? 'pointer' : 'grab'}
      >
        <DeckGLOverlay layers={[layer]} />
        {hovered && (
          <Popup
            longitude={hovered.position[0]}
            latitude={hovered.position[1]}
            anchor="bottom-right"
            offset={8}
            closeButton={false}
            closeOnClick={false}
          >
            <div className="station-popup" {...popupHandlers}>
              <Link to={stationUrl(hovered.reference)}>{hovered.label}</Link>
            </div>
          </Popup>
        )}
      </Map>
      <StationMapKey />
    </div>
  );
};

export default StationMap;

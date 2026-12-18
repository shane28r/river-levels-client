import { GeoJsonLayer } from '@deck.gl/layers';
import type { PickingInfo } from '@deck.gl/core';
import { MapboxOverlay, type MapboxOverlayProps } from '@deck.gl/mapbox';
import { Map, Popup, useControl } from '@vis.gl/react-maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { problemMessage } from '../../api/errors';
import { getStations } from '../../api/stationApi';
import { useApiRequest } from '../../hooks/useApiRequest';
import type { Station } from '../../types/station';
import ErrorMessage from '../common/ErrorMessage';
import './StationMap.css';

type Rgb = [number, number, number];

/** Point colour by what a station measures first. */
const PARAMETER_COLOURS: Record<string, Rgb> = {
  level: [255, 0, 0],
  flow: [0, 255, 0],
  rainfall: [0, 0, 255],
};
const DEFAULT_COLOUR: Rgb = [128, 128, 128];

interface StationProperties {
  reference: string;
  label: string;
  colour: Rgb;
}

type StationFeature = GeoJSON.Feature<GeoJSON.Point, StationProperties>;

const UK_VIEW = { latitude: 54, longitude: -1, zoom: 5 };
const STATION_ZOOM = 12;

const toFeatureCollection = (
  stations: Station[],
): GeoJSON.FeatureCollection<GeoJSON.Point, StationProperties> => ({
  type: 'FeatureCollection',
  features: stations.map((station) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [station.lon, station.lat] },
    properties: {
      reference: station.reference,
      label: station.label,
      colour: PARAMETER_COLOURS[station.measures[0]?.parameter ?? ''] ?? DEFAULT_COLOUR,
    },
  })),
});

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
  const [hovered, setHovered] = useState<StationFeature | null>(null);
  const stations = useApiRequest('stations', getStations);

  const layer = useMemo(
    () =>
      new GeoJsonLayer<StationProperties>({
        id: 'stations',
        data: stations.status === 'success' ? toFeatureCollection(stations.data) : [],
        stroked: false,
        filled: true,
        pointType: 'circle',
        getFillColor: (feature) => feature.properties.colour,
        getPointRadius: 500,
        pointRadiusScale: 0.3,
        pickable: true,
        onHover: (info: PickingInfo<StationFeature>) => setHovered(info.object ?? null),
      }),
    [stations],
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
        mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
        cursor={hovered ? 'pointer' : 'grab'}
      >
        <DeckGLOverlay layers={[layer]} />
        {hovered && (
          <Popup
            longitude={hovered.geometry.coordinates[0] ?? 0}
            latitude={hovered.geometry.coordinates[1] ?? 0}
            anchor="bottom-right"
            closeButton={false}
          >
            <div className="station-popup">
              <Link to={`/station?ref=${encodeURIComponent(hovered.properties.reference)}`}>
                {hovered.properties.label}
              </Link>
            </div>
          </Popup>
        )}
      </Map>
    </div>
  );
};

export default StationMap;

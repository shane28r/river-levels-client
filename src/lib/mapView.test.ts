import { MAP_STYLE_URL, mapLinkFor, STATION_ZOOM } from './mapView';

describe('mapView', () => {
  it('links to the station map centred on a point', () => {
    expect(mapLinkFor(52.79, -2.03)).toBe('/map?lat=52.79&lon=-2.03');
  });

  it('uses an https base map and a street-level zoom', () => {
    expect(MAP_STYLE_URL).toMatch(/^https:\/\//);
    expect(STATION_ZOOM).toBe(12);
  });
});

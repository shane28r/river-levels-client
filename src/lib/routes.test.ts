import { stationUrl } from './routes';

describe('stationUrl', () => {
  it('links to the station page', () => {
    expect(stationUrl('E2043')).toBe('/station?ref=E2043');
  });

  it('percent-encodes spaces, slashes and other reserved characters', () => {
    expect(stationUrl('ab c/1&x')).toBe('/station?ref=ab%20c%2F1%26x');
  });
});

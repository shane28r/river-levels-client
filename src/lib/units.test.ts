import { unitInfo } from './units';

describe('unitInfo', () => {
  it('has nothing for no unit', () => {
    expect(unitInfo(null)).toBeNull();
    expect(unitInfo('')).toBeNull();
  });

  it('calls mASD a river level from the gauge zero', () => {
    expect(unitInfo('mASD')).toEqual({
      symbol: 'm',
      axisTitle: 'River level (m)',
      note: "Measured from the gauge's own zero point, not from sea level or the riverbed.",
    });
  });

  it('calls mAOD a river level above sea level', () => {
    expect(unitInfo('mAOD')).toEqual({
      symbol: 'm',
      axisTitle: 'River level above sea level (m)',
      note: 'Measured above Ordnance Datum, which is roughly mean sea level.',
    });
  });

  it('ignores case', () => {
    expect(unitInfo('masd')?.axisTitle).toBe('River level (m)');
    expect(unitInfo('MAOD')?.axisTitle).toBe('River level above sea level (m)');
    expect(unitInfo('M3/S')?.symbol).toBe('m³/s');
  });

  it.each([
    ['m', 'm'],
    ['mm', 'mm'],
    ['m3/s', 'm³/s'],
    ['l/s', 'l/s'],
  ])('writes %s as %s, with no note', (unit, symbol) => {
    expect(unitInfo(unit)).toEqual({ symbol });
  });

  it('keeps an unknown unit as given', () => {
    expect(unitInfo('deg')).toEqual({ symbol: 'deg' });
  });
});

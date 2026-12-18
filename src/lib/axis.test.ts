import { valueAxisTitle } from './axis';

describe('valueAxisTitle', () => {
  it('adds the unit when known', () => {
    expect(valueAxisTitle('Daily maximum', 'mm')).toBe('Daily maximum (mm)');
  });

  it('writes a unit in its usual form', () => {
    expect(valueAxisTitle('Reading', 'm3/s')).toBe('Reading (m³/s)');
  });

  it('keeps an unknown unit as given', () => {
    expect(valueAxisTitle('Reading', 'furlongs')).toBe('Reading (furlongs)');
  });

  it('leaves it out otherwise', () => {
    expect(valueAxisTitle('Daily maximum', null)).toBe('Daily maximum');
  });

  it('calls a datum height a river level', () => {
    expect(valueAxisTitle('Reading', 'mASD')).toBe('River level (m)');
    expect(valueAxisTitle('Daily maximum', 'mAOD')).toBe('River level above sea level (m)');
  });
});

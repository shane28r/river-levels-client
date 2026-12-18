import { valueAxisTitle } from './axis';

describe('valueAxisTitle', () => {
  it('adds the unit when known', () => {
    expect(valueAxisTitle('Daily maximum', 'mm')).toBe('Daily maximum (mm)');
  });

  it('leaves it out otherwise', () => {
    expect(valueAxisTitle('Daily maximum', null)).toBe('Daily maximum');
  });
});

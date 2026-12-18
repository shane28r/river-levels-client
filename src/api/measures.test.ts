import type { Measure } from '../types/station';
import { selectMeasure } from './measures';

const measure = (id: string, parameter: string, qualifier: string | null): Measure => ({
  id,
  parameter,
  qualifier,
  unit: null,
});

describe('selectMeasure', () => {
  it('prefers river stage', () => {
    const stage = measure('stage', 'level', 'Stage');
    expect(
      selectMeasure([
        measure('flow', 'flow', null),
        measure('downstream', 'level', 'Downstream Stage'),
        stage,
      ]),
    ).toBe(stage);
  });

  it('then any level', () => {
    const level = measure('downstream', 'level', 'Downstream Stage');
    expect(selectMeasure([measure('flow', 'flow', null), level])).toBe(level);
  });

  it('then the first measure', () => {
    const rainfall = measure('rain', 'rainfall', null);
    expect(selectMeasure([rainfall, measure('flow', 'flow', null)])).toBe(rainfall);
  });

  it('returns undefined when there are no measures', () => {
    expect(selectMeasure([])).toBeUndefined();
  });
});

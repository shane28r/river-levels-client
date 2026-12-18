import {
  EARLIEST_START,
  canShift,
  defaultWindow,
  latestStart,
  monthStartOf,
  shiftMonths,
  toPickerDate,
  windowFrom,
} from './dateWindow';

const today = new Date('2026-12-18T10:00:00Z');

describe('latestStart', () => {
  it('is the month that makes the window end with the current month', () => {
    expect(latestStart(today)).toBe('2026-01-01');
  });

  it('uses the UTC month just after midnight UTC', () => {
    expect(latestStart(new Date('2027-01-01T00:30:00Z'))).toBe('2026-02-01');
  });
});

describe('defaultWindow', () => {
  it('ends today', () => {
    expect(defaultWindow(today)).toEqual({ start: '2026-01-01', end: '2026-12-18' });
  });
});

describe('windowFrom', () => {
  it('ends the day before the same date a year later', () => {
    expect(windowFrom('2025-03-01', today)).toEqual({ start: '2025-03-01', end: '2026-02-28' });
  });

  it('handles a leap year', () => {
    expect(windowFrom('2024-02-01', today)).toEqual({ start: '2024-02-01', end: '2025-01-31' });
    expect(windowFrom('2023-03-01', today)).toEqual({ start: '2023-03-01', end: '2024-02-29' });
  });

  it('never ends after today', () => {
    expect(windowFrom('2026-06-01', today).end).toBe('2026-12-18');
  });
});

describe('shiftMonths and canShift', () => {
  it('moves by whole months', () => {
    expect(shiftMonths('2025-01-01', 1, today)).toBe('2025-02-01');
    expect(shiftMonths('2025-01-01', -1, today)).toBe('2024-12-01');
  });

  it('stops at the earliest start', () => {
    expect(shiftMonths(EARLIEST_START, -1, today)).toBe(EARLIEST_START);
    expect(canShift(EARLIEST_START, -1, today)).toBe(false);
    expect(canShift('2022-02-01', -1, today)).toBe(true);
  });

  it('stops at the latest start', () => {
    expect(shiftMonths('2026-01-01', 1, today)).toBe('2026-01-01');
    expect(canShift('2026-01-01', 1, today)).toBe(false);
    expect(canShift('2025-12-01', 1, today)).toBe(true);
  });

  it('clamps a start picked out of range', () => {
    expect(shiftMonths('2020-05-01', 0, today)).toBe(EARLIEST_START);
    expect(shiftMonths('2026-11-01', 0, today)).toBe('2026-01-01');
  });
});

describe('picker dates', () => {
  it('takes the month of a date picked in local time', () => {
    expect(monthStartOf(new Date(2025, 2, 31, 23, 30))).toBe('2025-03-01');
  });

  it('shows a day as local midnight', () => {
    const date = toPickerDate('2025-03-01');
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([
      2025, 2, 1, 0,
    ]);
  });
});

import { UTCDate } from '@date-fns/utc';
import { addMonths, format, max, min, startOfMonth, subDays } from 'date-fns';

/** A range of UTC days, `YYYY-MM-DD`, both ends inclusive (as the API expects). */
export interface MonthWindow {
  start: string;
  end: string;
}

/** The first month with data worth showing. */
export const EARLIEST_START = '2022-01-01';

/** Months in a window. */
export const WINDOW_MONTHS = 12;

const toDay = (date: Date): string => format(date, 'yyyy-MM-dd');
const fromDay = (day: string): UTCDate => new UTCDate(`${day}T00:00:00Z`);
const utc = (date: Date): UTCDate => new UTCDate(date.getTime());

/** The latest start: the window that ends with the current month. */
export const latestStart = (today: Date): string =>
  toDay(addMonths(startOfMonth(utc(today)), 1 - WINDOW_MONTHS));

/** The window from a start month: 12 months less a day, but never past today. */
export const windowFrom = (start: string, today: Date): MonthWindow => {
  const end = subDays(addMonths(fromDay(start), WINDOW_MONTHS), 1);
  return { start, end: toDay(min([end, utc(today)])) };
};

/** The window shown first: the latest one, ending today. */
export const defaultWindow = (today: Date): MonthWindow => windowFrom(latestStart(today), today);

/** Move a start by whole months, kept between EARLIEST_START and latestStart(today). */
export const shiftMonths = (start: string, by: number, today: Date): string => {
  const shifted = addMonths(fromDay(start), by);
  const clamped = min([max([shifted, fromDay(EARLIEST_START)]), fromDay(latestStart(today))]);
  return toDay(clamped);
};

/** Whether moving by `by` months stays within the allowed starts. */
export const canShift = (start: string, by: number, today: Date): boolean =>
  shiftMonths(start, by, today) === toDay(addMonths(fromDay(start), by));

/** The first day of the month containing a date picked in the browser's time zone. */
export const monthStartOf = (picked: Date): string =>
  toDay(new UTCDate(Date.UTC(picked.getFullYear(), picked.getMonth(), 1)));

/** A `YYYY-MM-DD` day as a local date at midnight, for showing in the month picker. */
export const toPickerDate = (day: string): Date => {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, date);
};

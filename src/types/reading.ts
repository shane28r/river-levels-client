/** The highest value of one measure on one UTC day. */
export interface DailyReading {
  /** The UTC day, `YYYY-MM-DD`. */
  date: string;
  maxValue: number;
}

/** One reading from the Environment Agency's real-time API. */
export interface Reading {
  /** ISO 8601 date and time, in UTC. */
  dateTime: string;
  value: number;
}

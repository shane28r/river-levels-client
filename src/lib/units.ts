export interface UnitInfo {
  /** What follows a number: "m", "m³/s", or the unit as the EA gives it. */
  symbol: string;
  /** For a datum unit, the whole axis title, which replaces the graph's own label. */
  axisTitle?: string;
  /** One line to show under a graph. */
  note?: string;
}

const KNOWN: Record<string, UnitInfo> = {
  masd: {
    symbol: 'm',
    axisTitle: 'River level (m)',
    note: "Measured from the gauge's own zero point, not from sea level or the riverbed.",
  },
  maod: {
    symbol: 'm',
    axisTitle: 'River level above sea level (m)',
    note: 'Measured above Ordnance Datum, which is roughly mean sea level.',
  },
  m: { symbol: 'm' },
  mm: { symbol: 'mm' },
  'm3/s': { symbol: 'm³/s' },
  'l/s': { symbol: 'l/s' },
};

/** A unit from the EA in plain English, or null when there is no unit. Case is ignored. */
export const unitInfo = (unit: string | null): UnitInfo | null => {
  if (!unit) {
    return null;
  }
  return KNOWN[unit.toLowerCase()] ?? { symbol: unit };
};

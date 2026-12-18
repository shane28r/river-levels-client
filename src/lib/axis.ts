/** Axis title for a measure's values, with its unit when known. */
export const valueAxisTitle = (label: string, unit: string | null): string =>
  unit ? `${label} (${unit})` : label;

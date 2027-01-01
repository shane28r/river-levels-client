import { unitInfo } from './units';

/**
 * Axis title for a measure's values. A datum unit (mASD, mAOD) has its own plain-English
 * title; any other unit is added after the label; no unit leaves the label alone.
 */
export const valueAxisTitle = (label: string, unit: string | null): string => {
  const info = unitInfo(unit);
  if (!info) {
    return label;
  }
  return info.axisTitle ?? `${label} (${info.symbol})`;
};

/**
 * Side margins of a graph's plot area, in pixels. Fixed, not a share of the width, so that
 * value labels such as 0.285 or 123.456 fit on a narrow graph instead of being cut to "0…".
 */
export const PLOT_MARGINS = { left: 88, right: 32 };

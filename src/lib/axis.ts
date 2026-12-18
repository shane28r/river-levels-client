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

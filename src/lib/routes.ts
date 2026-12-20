/** The station page for a reference, percent-encoded. */
export const stationUrl = (reference: string): string =>
  `/station?ref=${encodeURIComponent(reference)}`;

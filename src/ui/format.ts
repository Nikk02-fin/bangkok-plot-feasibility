// Number formats for the UI. M6 adds formatThaiArea and formatRatio here.
export function formatArea(m2: number): string {
  return `${Math.round(m2).toLocaleString('en-US')} m²`;
}
export function formatM(m: number): string {
  return `${(Math.round(m * 10) / 10).toLocaleString('en-US')} m`;
}

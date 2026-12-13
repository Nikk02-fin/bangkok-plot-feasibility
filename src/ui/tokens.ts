// Design tokens: direction A, "Slate survey", picked by the candidate on 2026-12-12 (docs/decisions.md).
// The three candidate directions are kept as screenshots in docs/screens/. CSS custom properties live in
// tokens.css; map paint is here because MapLibre and three.js take colours as values, not CSS.

export interface MapTokens {
  /** Overrides for the Protomaps light flavour (only colour keys). */
  flavor: Record<string, string>;
  /** Context massing. Measured: height from a tag or storeys. Estimated: the 9 m default, drawn quieter. */
  measured: string;
  estimated: string;
  estimatedOpacity: number;
  measuredOpacity: number;
  /** MapLibre light: azimuth and polar angle in degrees, intensity 0 to 1. Azimuth 200: Bangkok (13.7 N)
   *  has the sun in the south most of the year, and it lights the faces a street-side camera sees. */
  light: { color: string; intensity: number; azimuth: number; polar: number };
  /** The subject: allowed space and plot outline. */
  envelope: string;
  envelopeOpacity: number;
  envelopeEdge: string;
  plotLine: string;
  plotFillOpacity: number;
  label: string;
  labelHalo: string;
  /** The app's own labels on the 3D (edges, setbacks, sky plane): Graphite, darker than the street names. */
  plotLabel: string;
}

export const ACCENT = '#0d7480';

/**
 * Status colours. Pass and fail are never shown by colour alone (always a glyph and a word) and never in the
 * accent: each hue sits at least 60 degrees from the teal (tests/ui/tokens.test.ts).
 */
export const STATUS = {
  pass: { colour: '#3f7d14', glyph: '✓', word: 'Pass' },
  fail: { colour: '#b42318', glyph: '✕', word: 'Fail' },
  caution: { colour: '#a15c00', glyph: '!', word: 'To confirm' },
} as const;
export type StatusKind = keyof typeof STATUS;

/** Confidence marks in the rules table: shape and colour both differ, neither is the accent. */
export const CONFIDENCE = {
  high: { colour: '#1f3038', shape: 'filled', word: 'Read in the primary text' },
  medium: { colour: '#a15c00', shape: 'ring', word: 'Our reading, medium confidence' },
} as const;

const ground = (earth: string, park: string, water: string) => ({
  background: earth, earth, park_a: park, park_b: park, wood_a: park, wood_b: park, scrub_a: park, scrub_b: park,
  school: earth, hospital: earth, industrial: earth, pedestrian: earth, military: earth, zoo: park, sand: earth, beach: earth,
  water, aerodrome: earth,
});
const roads = (fill: string, casing: string) => ({
  major: fill, minor_a: fill, minor_b: fill, minor_service: fill, other: fill, link: fill, highway: fill,
  bridges_major: fill, bridges_minor: fill, bridges_other: fill, bridges_link: fill, bridges_highway: fill,
  major_casing_early: casing, major_casing_late: casing, minor_casing: casing, minor_service_casing: casing, link_casing: casing,
  highway_casing_early: casing, highway_casing_late: casing,
  bridges_major_casing: casing, bridges_minor_casing: casing, bridges_other_casing: casing, bridges_link_casing: casing, bridges_highway_casing: casing,
  pier: casing,
});
const labels = (ink: string, halo: string, place: string) => ({
  roads_label_minor: ink, roads_label_minor_halo: halo, roads_label_major: ink, roads_label_major_halo: halo,
  subplace_label: place, subplace_label_halo: halo, city_label: place, city_label_halo: halo,
});

export const MAP: MapTokens = {
  flavor: { ...ground('#eef1f2', '#dfe8e2', '#bcd4da'), ...roads('#ffffff', '#dfe5e8'), ...labels('#7d8b92', '#f7f9fa', '#4d5d64') },
  measured: '#fbfcfd', estimated: '#e7ecee', measuredOpacity: 1, estimatedOpacity: 0.72,
  light: { color: '#ffffff', intensity: 0.22, azimuth: 200, polar: 50 },
  envelope: ACCENT, envelopeOpacity: 0.55, envelopeEdge: '#06464e', plotLine: ACCENT, plotFillOpacity: 0.12,
  label: '#4d5d64', labelHalo: '#f7f9fa', plotLabel: '#1f3038',
};

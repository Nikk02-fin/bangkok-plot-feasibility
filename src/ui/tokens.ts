// Design tokens. Three candidate directions (docs/screens/direction-a/b/c.png); the candidate picks one
// and the other two are deleted. CSS custom properties live in tokens.css under [data-direction].
// Map paint is here because MapLibre and three.js take colours as values, not CSS.

export type DirectionId = 'a' | 'b' | 'c';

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
}

export interface Direction { id: DirectionId; name: string; summary: string; fonts: string; map: MapTokens }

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

export const DIRECTIONS: Record<DirectionId, Direction> = {
  a: {
    id: 'a', name: 'Slate survey', fonts: 'Geist, Geist Mono',
    summary: 'Frost and slate ground, one teal subject. Cool white massing under a south-south-west sun. Dealt palette 1.',
    map: {
      flavor: { ...ground('#eef1f2', '#dfe8e2', '#bcd4da'), ...roads('#ffffff', '#dfe5e8'), ...labels('#7d8b92', '#f7f9fa', '#4d5d64') },
      measured: '#fbfcfd', estimated: '#e7ecee', measuredOpacity: 1, estimatedOpacity: 0.72,
      light: { color: '#ffffff', intensity: 0.22, azimuth: 200, polar: 50 },
      envelope: '#0d7480', envelopeOpacity: 0.55, envelopeEdge: '#06464e', plotLine: '#0d7480', plotFillOpacity: 0.12,
      label: '#4d5d64', labelHalo: '#f7f9fa',
    },
  },
  b: {
    id: 'b', name: 'Cobalt model', fonts: 'Manrope, JetBrains Mono',
    summary: 'Cool grey ground under white card-model massing, one cobalt subject. Stronger shade. Dealt palette 2.',
    map: {
      flavor: { ...ground('#e3e6ea', '#d6dedb', '#c2cad5'), ...roads('#f5f6f8', '#d3d7dd'), ...labels('#6b717b', '#eef0f3', '#2e333b') },
      measured: '#ffffff', estimated: '#eef0f3', measuredOpacity: 1, estimatedOpacity: 0.62,
      light: { color: '#ffffff', intensity: 0.36, azimuth: 200, polar: 50 },
      envelope: '#1f2de6', envelopeOpacity: 0.5, envelopeEdge: '#111a8f', plotLine: '#1f2de6', plotFillOpacity: 0.14,
      label: '#2e333b', labelHalo: '#eef0f3',
    },
  },
  c: {
    id: 'c', name: 'Paper and signal', fonts: 'IBM Plex Sans, IBM Plex Mono',
    summary: 'Warm paper ground and cream massing, one signal-orange subject, like a marked-up site plan. Off-deal.',
    map: {
      flavor: { ...ground('#eee8dc', '#dfe2cf', '#c6d5d2'), ...roads('#fbf8f2', '#e0d8c8'), ...labels('#887e6e', '#f6f2ea', '#4a4339') },
      measured: '#fdfbf6', estimated: '#f0ebe1', measuredOpacity: 1, estimatedOpacity: 0.68,
      light: { color: '#fff3e2', intensity: 0.28, azimuth: 200, polar: 50 },
      envelope: '#e0531f', envelopeOpacity: 0.55, envelopeEdge: '#8f300c', plotLine: '#e0531f', plotFillOpacity: 0.14,
      label: '#4a4339', labelHalo: '#f6f2ea',
    },
  },
};

export function directionFromUrl(search: string): DirectionId {
  const d = new URLSearchParams(search).get('d');
  return d === 'b' || d === 'c' ? d : 'a';
}

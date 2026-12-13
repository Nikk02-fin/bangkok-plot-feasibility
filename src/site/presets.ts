// Example plots: real open sites inside the traced block, outlines from OpenStreetMap (ODbL), closing point
// dropped. The frontage is the edge nearest a public road, with no ditch or private aisle between; its width is an
// estimate (no right-of-way width was found for any of them: docs/research/followup-research.md section 7.6),
// labelled as such on screen, for the user to confirm. The legal width is certified per plot by the district office.

export interface Preset {
  id: string;
  name: string;
  shape: 'rectangle' | 'l-shape' | 'corner';
  /** What the site is, and where its road width comes from, for the picker. */
  note: string;
  ring: [number, number][];
  frontageEdge: number;
  roadName: string | null;
  /** Right-of-way estimate in metres. Not measured: the user confirms or changes it. */
  roadEstimateM: number;
  osm: string;
  /** Area of the OSM outline, for the test that the outline was copied whole. */
  osmAreaM2: number;
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'thonglo-car-park',
    name: 'Car park off Thong Lo',
    shape: 'rectangle',
    note: 'Four-sided surface car park, about 2,200 m², on an unnamed lane. Road width 6 m: the stricter fit to about 5.2 m paved (2 lanes, no footpath). The legal width is certified per plot by the Watthana district office.',
    ring: [[100.579453, 13.7333561], [100.5799247, 13.7331703], [100.5798744, 13.7328546], [100.5793651, 13.7329619]],
    frontageEdge: 1,
    roadName: null,
    roadEstimateM: 6,
    osm: 'https://www.openstreetmap.org/way/323691173',
    osmAreaM2: 2203,
  },
  {
    // Replaced the L-shaped car park near Khlong Saen Saep (way 341151979) on 13 Dec: OSM maps a ditch between
    // that plot and its lane, so it did not front a public road. This is the only L-shaped open plot in the block
    // that does (a search of the committed OSM extract; docs/decisions.md).
    id: 'sukhumvit-l-site',
    name: 'L-shaped site on Sukhumvit, near Soi 53/1',
    shape: 'l-shape',
    note: 'L-shaped construction site, about 1,200 m², on Sukhumvit Road. Road width 30 m: an estimate, as for the corner site. The legal width is certified per plot by the Watthana district office.',
    ring: [[100.5782282, 13.7246373], [100.578306, 13.7247506], [100.5783406, 13.7249926], [100.5786039, 13.7249572], [100.5785608, 13.7246555], [100.5784863, 13.7247038], [100.5783751, 13.724542]],
    frontageEdge: 6,
    roadName: 'Sukhumvit Road',
    roadEstimateM: 30,
    osm: 'https://www.openstreetmap.org/way/1251925241',
    osmAreaM2: 1190,
  },
  {
    id: 'skv53',
    name: 'Sukhumvit 53 corner site',
    shape: 'corner',
    note: 'Construction site, about 8,300 m², at Sukhumvit Road and Soi 53 (former Bangkok Prep campus). Road width 30 m: an estimate. Its side road, Soi 53 (about 9 m), is not modelled. The legal width is certified per plot by the Watthana district office.',
    ring: [[100.5771814, 13.7253555], [100.5767599, 13.7260317], [100.5768192, 13.7262659], [100.5777663, 13.7260511], [100.5776086, 13.7250728]],
    frontageEdge: 4,
    roadName: 'Sukhumvit Road',
    roadEstimateM: 30,
    osm: 'https://www.openstreetmap.org/way/303716617',
    osmAreaM2: 8285,
  },
];

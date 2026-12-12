// Example plots: real open sites inside the traced block, outlines from OpenStreetMap (ODbL), closing point
// dropped. The frontage is the edge nearest a public road; its width is a rough estimate, labelled as such on
// screen, for the user to confirm.

export interface Preset {
  id: string;
  name: string;
  shape: 'rectangle' | 'l-shape' | 'corner';
  /** One line on what the site is, for the picker. */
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
    note: 'Four-sided surface car park, about 2,200 m², on a side soi',
    ring: [[100.579453, 13.7333561], [100.5799247, 13.7331703], [100.5798744, 13.7328546], [100.5793651, 13.7329619]],
    frontageEdge: 1,
    roadName: null,
    roadEstimateM: 8,
    osm: 'https://www.openstreetmap.org/way/323691173',
    osmAreaM2: 2203,
  },
  {
    id: 'saen-saep-car-park',
    name: 'L-shaped car park near Khlong Saen Saep',
    shape: 'l-shape',
    note: 'L-shaped car park, about 2,600 m², on a narrow lane',
    ring: [[100.5672249, 13.7442807], [100.5671658, 13.7440644], [100.5678257, 13.7439133], [100.5679284, 13.7443426], [100.5676272, 13.7444162], [100.5675727, 13.7441954]],
    frontageEdge: 0,
    roadName: null,
    roadEstimateM: 6,
    osm: 'https://www.openstreetmap.org/way/341151979',
    osmAreaM2: 2608,
  },
  {
    id: 'skv53',
    name: 'Sukhumvit 53 corner site',
    shape: 'corner',
    note: 'Construction site, about 8,300 m², at Sukhumvit Road and Soi 53 (former Bangkok Prep campus)',
    ring: [[100.5771814, 13.7253555], [100.5767599, 13.7260317], [100.5768192, 13.7262659], [100.5777663, 13.7260511], [100.5776086, 13.7250728]],
    frontageEdge: 4,
    roadName: 'Sukhumvit Road',
    roadEstimateM: 30,
    osm: 'https://www.openstreetmap.org/way/303716617',
    osmAreaM2: 8285,
  },
];

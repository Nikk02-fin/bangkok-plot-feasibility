// The heights chip counts what is drawn: every building in the site file, by its height source.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import summary from '../../data/site/heights-summary.json';

const site = JSON.parse(readFileSync(new URL('../../public/data/site.geojson', import.meta.url), 'utf8')) as { features: { properties: { kind: string; height_source?: string } }[] };

describe('neighbour heights', () => {
  it('the counts are the buildings drawn: 4,410 of 4,838 at the 9 m estimate (91 %), 232 from storeys, 196 from a height', () => {
    const drawn = site.features.filter((f) => f.properties.kind === 'building');
    const by = (s: string) => drawn.filter((f) => f.properties.height_source === s).length;
    expect({ total: drawn.length, estimate: by('estimate'), levels: by('levels'), tag: by('tag') }).toEqual({ total: 4838, estimate: 4410, levels: 232, tag: 196 });
    expect(summary.coverage.site).toMatchObject({ total: 4838, estimate: 4410, levels: 232, tag: 196 });
    expect(Math.round((100 * 4410) / 4838)).toBe(91);
  });
});

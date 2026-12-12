import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import table from '../../data/rules/y10.json';

const mirror = readFileSync(new URL('../../docs/research/rules.md', import.meta.url), 'utf8');

describe('rule table mirrors docs/research/rules.md', () => {
  it.each(table.rules.map((r) => [r.id, r.clause]))('%s clause "%s" appears in rules.md', (_id, clause) => {
    expect(mirror).toContain(clause);
  });
  it('every rule carries a clause, a source page and a confidence', () => {
    for (const r of table.rules) {
      expect(r.clause.length).toBeGreaterThan(0);
      expect(r.source).toMatch(/^(plan|bma|mr33|mr55|ann281) p\. \d+$/);
      expect(['high', 'medium']).toContain(r.confidence);
    }
  });
  it('rule ids are unique', () => {
    const ids = table.rules.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

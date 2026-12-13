// The report's known limits say what README.md's "Known limits" says.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KNOWN_LIMITS } from '../../src/ui/report/limits';

const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
const section = readme.slice(readme.indexOf('## Known limits'));

describe('known limits', () => {
  it('each one in the report heads a bullet in the README', () => {
    for (const k of KNOWN_LIMITS) {
      const head = k.split(':')[0]!.split(' are ')[0]!.trim();
      expect(section, head).toMatch(new RegExp(`\\*\\*${head.split(' ')[0]}`, 'i'));
    }
  });
});

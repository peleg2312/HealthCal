import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * public/index.html preloads the root layout's fonts so they download beside the scripts. A preload names the file
 * as the web export writes it (`/assets/node_modules/<package path>.<md5 of the file>.ttf`), so these lines must
 * follow the font packages: a stale hash only wastes a download (the app still loads its fonts), which is why it
 * is a test and not a crash.
 */
const ROOT = join(__dirname, '../../..');
const html = readFileSync(join(ROOT, 'public/index.html'), 'utf8');
const layout = readFileSync(join(ROOT, 'src/app/_layout.tsx'), 'utf8');

const preloads = [...html.matchAll(/<link rel="preload" href="\/assets\/node_modules\/([^"]+)\.([0-9a-f]{32})\.ttf" as="font" type="font\/ttf" crossorigin \/>/g)].map((m) => ({
  path: m[1],
  hash: m[2],
}));

/** The faces `useFonts` loads in the root layout, by their export names ("HankenGrotesk_400Regular"). */
const loaded = (() => {
  const call = layout.match(/useFonts\(\{([^}]*)\}\)/);
  return call ? call[1].split(',').map((s) => s.trim()).filter(Boolean) : [];
})();

describe('font preloads in public/index.html', () => {
  it('preloads exactly the faces the root layout loads', () => {
    expect(loaded.length).toBeGreaterThan(0);
    expect(preloads.map((p) => p.path.split('/').pop()).sort()).toEqual([...loaded].sort());
  });

  it('names each file with the hash the export gives it', () => {
    for (const p of preloads) {
      const file = join(ROOT, 'node_modules', `${p.path}.ttf`);
      expect(existsSync(file), file).toBe(true);
      expect(createHash('md5').update(readFileSync(file)).digest('hex'), p.path).toBe(p.hash);
    }
  });
});

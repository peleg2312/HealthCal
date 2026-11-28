/** The widgets' glyphs: lucide's grid and stroke, and the photo glyph the AI family's own. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { glyphSvg, PHOTO_PATHS, type GlyphName } from './glyphs';

describe('glyphSvg', () => {
  it('draws each glyph on the 24 grid at the size asked, in the ink given', () => {
    for (const name of ['glass', 'search', 'photo', 'repeat', 'diary', 'undo', 'add'] as GlyphName[]) {
      const svg = glyphSvg(name, 18, '#1A1C17', 2);
      expect(svg).toContain('viewBox="0 0 24 24"');
      expect(svg).toContain('width="36"');
      expect(svg).toContain('stroke="#1A1C17"');
      expect(svg).toContain('stroke-width="2.2"');
    }
  });

  it('the photo glyph is the AI’s own (AiGlyph "photo"): the camera whose lens is the drop', () => {
    const source = readFileSync(path.join(__dirname, '..', 'ai', 'mark', 'AiGlyph.tsx'), 'utf8');
    for (const d of [...PHOTO_PATHS.strokes, PHOTO_PATHS.drop!]) expect(source).toContain(d);
  });
});

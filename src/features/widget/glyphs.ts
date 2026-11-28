/**
 * The widgets' button glyphs as SVG strings (the widget is a picture, so the app's icon components
 * cannot draw them): lucide's own paths on its 24 grid, stroke 2.2 as on a button, round caps and
 * joins, in the button's ink. Pure, tested (glyphs.test.ts, which also holds 'photo' to the AI
 * family's own path in `@/features/ai/mark/AiGlyph.tsx`).
 *
 * - 'glass': the open cup with its level line (the water glass, as the estimate cup without its drop).
 * - 'search': lucide Search. 'repeat': lucide Repeat. 'diary': lucide BookOpen. 'undo': lucide Undo2.
 * - 'photo': the AI's photo glyph (`AiGlyph` 'photo'): a camera whose lens is the AI's drop.
 * - 'add': lucide Plus.
 */
export type GlyphName = 'glass' | 'search' | 'photo' | 'repeat' | 'diary' | 'undo' | 'add';

const STROKES: Record<GlyphName, { strokes: string[]; drop?: string }> = {
  glass: { strokes: ['M6 4v13a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4V4', 'M6 13.5h12'] },
  search: { strokes: ['m21 21-4.34-4.34', 'M19 11a8 8 0 1 1-16 0a8 8 0 1 1 16 0z'] },
  photo: {
    strokes: [
      'M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z',
    ],
    drop: 'M12 9.6l3.4 3.4-3.4 3.4-3.4-3.4z',
  },
  repeat: { strokes: ['m17 2 4 4-4 4', 'M3 11v-1a4 4 0 0 1 4-4h14', 'm7 22-4-4 4-4', 'M21 13v1a4 4 0 0 1-4 4H3'] },
  diary: {
    strokes: ['M12 5v16', 'M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z'],
  },
  undo: { strokes: ['M9 14 4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11'] },
  add: { strokes: ['M5 12h14', 'M12 5v14'] },
};

/** The photo glyph's paths, for the test that holds them to the AI family's. */
export const PHOTO_PATHS = STROKES.photo;

const esc = (c: string) => c.replace(/[^#0-9A-Za-z(),. ]/g, '');

/** One glyph, `size` dp square, in `color`, drawn at `density` pixels per dp. */
export function glyphSvg(name: GlyphName, size: number, color: string, density = 1, strokeWidth = 2.2): string {
  const g = STROKES[name];
  const ink = esc(color);
  const paths = g.strokes.map((d) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>`);
  if (g.drop) paths.push(`<path d="${g.drop}" fill="${ink}" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/>`);
  const px = Math.round(size * (density > 0 ? density : 1) * 100) / 100;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 24 24">${paths.join('')}</svg>`;
}

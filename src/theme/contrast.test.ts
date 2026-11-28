/**
 * The contrast rules of the project guide, as a test. Every pair the guide
 * promises is computed for all seven palettes, so a palette change that
 * breaks one fails here instead of in a review. The three original palettes
 * (dark, light, Blossom) keep their two recorded exceptions; the four added
 * beside them (Butter, Honey and Java from the owner's five-colour palette, and
 * Raspberry night) are held to the full rule with none (the last block).
 *
 * WCAG ratios: 4.5:1 for text, 3:1 for large numbers and for the lines and
 * outlines that carry meaning (the level line, the cup's outline, a fill on
 * its card). Colour differences are CIEDE2000.
 */
import { describe, expect, it } from 'vitest';

import { coachMarkFill } from '@/features/coach/markFill';

import { contrast, deltaE, luminance, over, parseHex } from './contrast';
import { THEME_NAMES, type ThemeName } from './resolve';
import {
  blossomColors,
  butterColors,
  chartFillOpacity,
  darkColors,
  honeyColors,
  isDarkTheme,
  javaColors,
  lightColors,
  paletteFor,
  raspberryColors,
  PALETTES as THEME_PALETTES,
  THEME_IS_DARK,
  type ThemeColors,
} from './tokens';

const PALETTES = { dark: darkColors, light: lightColors, blossom: blossomColors, butter: butterColors, honey: honeyColors, java: javaColors, raspberry: raspberryColors } as const;
type Name = keyof typeof PALETTES;
const NAMES = Object.keys(PALETTES) as Name[];
/** The palettes added beside the first three (the owner's five colours, and Raspberry night): the guide's full rule, no exception. */
const STRICT = ['butter', 'honey', 'java', 'raspberry'] as const satisfies readonly Name[];

/**
 * Checks parked for the colour designer while Honey and Java had their first values (the lead's
 * D6: Java's raspberry cup, Honey's over mark that cannot be missed). They all pass now, so the
 * list is empty and every check runs as an ordinary `it`. Nothing may be added to this list.
 */
const FOR_THE_DESIGNER = new Set<string>([]);

/** `it`, or `it.fails` for a check listed for the colour designer. */
function check(name: string, title: string) {
  return FOR_THE_DESIGNER.has(`${name}: ${title}`) ? it.fails : it;
}

const DATA = ['calories', 'protein', 'carbs', 'fat', 'water', 'exercise', 'sleep', 'weight'] as const;
type Key = keyof ThemeColors;

/** Every failing pair in one message, so one run shows all of them. */
function failures(rows: { what: string; ratio: number; min: number }[]): string[] {
  return rows.filter((r) => r.ratio < r.min).map((r) => `${r.what}: ${r.ratio.toFixed(2)} is under ${r.min}`);
}

function pairs(name: Name, fgs: Key[], bgs: Key[], min: number) {
  const c = PALETTES[name];
  return fgs.flatMap((fg) => bgs.map((bg) => ({ what: `${name} ${fg} on ${bg}`, ratio: contrast(c[fg], c[bg]), min })));
}

describe('the colour maths', () => {
  it('computes WCAG contrast', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#FFFFFF', '#FFFFFF')).toBe(1);
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(luminance('#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('flattens a translucent colour onto its background', () => {
    expect(over('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(over('#FF000080', '#FFFFFF')).toBe('#FF7F7F');
    expect(parseHex('#BF44201A').alpha).toBeCloseTo(0.102, 3);
    expect(() => parseHex('red')).toThrow();
  });

  it('computes CIEDE2000', () => {
    expect(deltaE('#336699', '#336699')).toBe(0);
    // Sharma, Wu and Dalal's reference pairs are in Lab; these sRGB pairs were checked against two other implementations.
    expect(deltaE('#FF0000', '#00FF00')).toBeCloseTo(86.6, 0);
    expect(deltaE('#FFFFFF', '#000000')).toBeCloseTo(100, 0);
  });
});

describe.each(NAMES)('%s palette', (name) => {
  const c = PALETTES[name];

  it('has only opaque six-digit colours, apart from the two that are meant to be translucent', () => {
    for (const [key, value] of Object.entries(c)) {
      const { alpha } = parseHex(value);
      if (key === 'overlay' || key === 'primarySoft') continue;
      expect(alpha, key).toBe(1);
    }
  });

  it('keeps reading text at 7:1 (WCAG 1.4.6): text and textSecondary on the page, the card, the soft surface and the tab bar', () => {
    // Notice paragraphs are textSecondary on surfaceAlt, captions and row lines on bg and surface.
    expect(failures(pairs(name, ['text', 'textSecondary'], ['bg', 'bgElevated', 'surface', 'surfaceAlt', 'tabBar'], 7))).toEqual([]);
  });

  it("draws a borderless control in its own ink: actionInk 4.5:1 where it sits and at least 15 apart from the calorie ink", () => {
    expect(failures(pairs(name, ['actionInk'], ['bg', 'bgElevated', 'surface', 'surfaceAlt'], 4.5))).toEqual([]);
    expect(deltaE(c.actionInk, c.caloriesInk), `${name} actionInk vs caloriesInk`).toBeGreaterThanOrEqual(15);
  });

  it('draws a dash that carries meaning (a goal line, the empty meal slot) at 3:1 on the page and the card', () => {
    expect(failures(pairs(name, ['dashEdge'], ['bg', 'bgElevated', 'surface'], 3))).toEqual([]);
  });

  it('draws the calorie colour as a solid bar at 3:1 on the card, and the same as the cup fill wherever that already is', () => {
    expect(contrast(c.caloriesBar, c.surface), `${name} caloriesBar on surface`).toBeGreaterThanOrEqual(3);
    if (contrast(c.calories, c.surface) >= 3) expect(c.caloriesBar).toBe(c.calories);
    // The over part of a bar sits right on it: the amber stays apart, as from every data colour.
    expect(deltaE(c.warning, c.caloriesBar), `${name} warning vs caloriesBar`).toBeGreaterThanOrEqual(15);
  });

  it('keeps body text at 4.5:1 on every surface it is used on', () => {
    expect(
      failures([
        ...pairs(name, ['text', 'textSecondary'], ['bg', 'bgElevated', 'surface', 'surfaceAlt', 'tabBar'], 4.5),
        // textTertiary is allowed on bg, surface and the tab bar only (never on surfaceAlt).
        ...pairs(name, ['textTertiary'], ['bg', 'surface', 'tabBar'], 4.5),
        // success is ink, so done marks and labels read like text.
        ...pairs(name, ['success'], ['bg', 'surface', 'surfaceAlt'], 4.5),
      ]),
    ).toEqual([]);
  });

  it('keeps status text at 4.5:1: warningInk and danger on bg, surface and surfaceAlt', () => {
    expect(failures(pairs(name, ['warningInk', 'danger'], ['bg', 'surface', 'surfaceAlt'], 4.5))).toEqual([]);
  });

  it('keeps accent text at 4.5:1: primary on surface, primaryInk everywhere else', () => {
    expect(
      failures([
        ...pairs(name, ['primary'], ['surface'], 4.5),
        ...pairs(name, ['primaryInk'], ['bg', 'surface', 'surfaceAlt'], 4.5),
        // The soft button: primaryInk on the primarySoft fill, over a card or over the page.
        { what: `${name} primaryInk on primarySoft over surface`, ratio: contrast(c.primaryInk, over(c.primarySoft, c.surface)), min: 4.5 },
        { what: `${name} primaryInk on primarySoft over bg`, ratio: contrast(c.primaryInk, over(c.primarySoft, c.bg)), min: 4.5 },
        // The primary button's label.
        ...pairs(name, ['onPrimary'], ['primary'], 4.5),
      ]),
    ).toEqual([]);
  });

  it('keeps number inks readable: caloriesInk 4.5:1 on surface, 3:1 (large numbers) on bg and surfaceAlt', () => {
    expect(failures([...pairs(name, ['caloriesInk'], ['surface'], 4.5), ...pairs(name, ['caloriesInk'], ['bg', 'surfaceAlt'], 3), ...pairs(name, ['warningInk'], ['bg', 'surface', 'surfaceAlt'], 4.5)])).toEqual([]);
  });

  it('keeps the inverted labels readable: the toast, a selected chip and the scrub label put bg on text', () => {
    expect(failures(pairs(name, ['bg'], ['text'], 4.5))).toEqual([]);
  });

  it('draws the level line at 3:1 against the empty part of every cup and bar', () => {
    expect(failures(pairs(name, ['rim'], ['vesselEmpty', 'track', 'surface', 'bg'], 3))).toEqual([]);
  });

  it('draws the keyboard focus ring (the level line, `rim`) at 3:1 on every surface a control sits on, the tab bar included', () => {
    // WCAG 2.4.13 and 1.4.11: the web's one focus ring (src/ui/Pressable.tsx, `useFocusRing`) is drawn in `rim`.
    expect(failures(pairs(name, ['rim'], ['bg', 'bgElevated', 'surface', 'surfaceAlt', 'tabBar'], 3))).toEqual([]);
  });

  it("draws the coach cup's unread level line at 3:1 on its primarySoft tint over the page (the tab header)", () => {
    expect(contrast(c.rim, over(c.primarySoft, c.bg)), `${name} rim on primarySoft over bg`).toBeGreaterThanOrEqual(3);
  });

  it("draws a text field's outline at 3:1 against the field's fill and the page and card around it", () => {
    // WCAG 1.4.11: a field's complete border is what identifies it. The field is filled with the card colour.
    expect(failures(pairs(name, ['fieldEdge'], ['surface', 'bg', 'bgElevated'], 3))).toEqual([]);
  });

  it('keeps the progress track a neutral step off the card, with the water bar 3:1 on it', () => {
    // An empty track reads as empty, never as a pale fill (Butter's cerulean track did, at 1.84:1).
    const step = contrast(c.track, c.surface);
    expect(step, `${name} track on surface`).toBeLessThanOrEqual(1.3);
    expect(contrast(c.water, c.track), `${name} water on track`).toBeGreaterThanOrEqual(3);
  });

  it('draws marks over the camera picture in white in every look', () => {
    expect(c.cameraInk).toBe('#FFFFFF');
  });

  it('draws the cup outline at 3:1 on the page and on a card', () => {
    expect(failures(pairs(name, ['vesselEdge'], ['bg', 'surface', 'vesselEmpty'], 3))).toEqual([]);
  });

  it('leaves the empty part of a cup empty: vesselEmpty is the card colour', () => {
    expect(c.vesselEmpty).toBe(c.surface);
  });

  it('keeps the exercise hatching visible in the empty cup', () => {
    expect(c.headroom).toBe(c.exercise);
    expect(failures(pairs(name, ['headroom'], ['vesselEmpty'], 3))).toEqual([]);
  });

  check(name, 'keeps every data fill at 3:1 on a card')('keeps every data fill at 3:1 on a card', () => {
    const rows = [...DATA, 'warning' as const].map((k) => ({ what: `${name} ${k} fill on surface`, ratio: contrast(c[k], c.surface), min: 3 }));
    // The one documented exception: Blossom's tickle-pink calorie fill is 2.4:1 on the card. It is
    // the owner's colour, it is never text, and in a cup the raspberry rim and outline carry its shape.
    // A bar has no outline, so a calorie bar is drawn in `caloriesBar`, 3:1 on the card (tested above).
    const known = name === 'blossom' ? rows.filter((r) => r.what.includes('calories')) : [];
    expect(failures(rows.filter((r) => !known.includes(r)))).toEqual([]);
    for (const r of known) expect(r.ratio, r.what).toBeGreaterThan(2.3);
  });

  check(name, 'keeps status colours apart from the accent and from each other')('keeps status colours apart from the accent and from each other', () => {
    // Destructive must not look like the brand button.
    expect(deltaE(c.danger, c.primary), 'danger vs primary').toBeGreaterThanOrEqual(15);
    expect(deltaE(c.danger, c.warning), 'danger vs warning').toBeGreaterThanOrEqual(15);
    // Amber means "over" and nothing else.
    for (const k of DATA) expect(deltaE(c.warning, c[k]), `warning vs ${k}`).toBeGreaterThanOrEqual(15);
    // Done marks are ink, not a ninth green that could be taken for exercise or carbs.
    expect(c.success).toBe(c.text);
  });

  it('keeps the eight data colours at least 12 apart', () => {
    const close: string[] = [];
    for (let i = 0; i < DATA.length; i++) {
      for (let j = i + 1; j < DATA.length; j++) {
        const d = deltaE(c[DATA[i]], c[DATA[j]]);
        if (d < 12) close.push(`${name} ${DATA[i]} and ${DATA[j]}: ${d.toFixed(1)}`);
      }
    }
    expect(close).toEqual([]);
  });
});

/**
 * The level line on top of a fill. The guide wants it at 3:1 against the fill
 * under it, and the light palette does that: its line is near-black ink and
 * every fill is a mid tone.
 *
 * Dark and Blossom cannot, by arithmetic rather than by choice of shade. Dark
 * fills are pastels (luminance 0.31 to 0.60) in a near-black cup (0.013): a
 * line 3:1 off the lightest fill would need a luminance above 1, and one 3:1
 * darker than the darkest fill would be under 2:1 against the empty cup, where
 * the line matters most. Blossom's line is the raspberry accent, whose
 * luminance (0.16) sits in the middle of its fills (0.09 to 0.40). Both
 * palettes are kept as they are on the owner's instruction, so there the test
 * holds the line to what makes the level readable: 3:1 against the empty cup
 * (tested above for every palette) and a clear colour difference from each
 * fill, so the line never merges into one.
 */
describe('the level line on a fill', () => {
  it('light: the ink line is 3:1 against every data fill', () => {
    const c = lightColors;
    expect(failures([...DATA, 'warning' as const, 'primary' as const].map((k) => ({ what: `light rim on ${k}`, ratio: contrast(c.rim, c[k]), min: 3 })))).toEqual([]);
  });

  it.each(['dark', 'blossom'] as const)('%s: the line differs from every data fill and the solid calorie bar by at least 14 (CIEDE2000)', (name) => {
    const c = PALETTES[name];
    const merged = [...DATA, 'warning' as const, 'caloriesBar' as const].map((k) => ({ k, d: deltaE(c.rim, c[k]) })).filter((r) => r.d < 14);
    expect(merged.map((r) => `${name} rim and ${r.k}: ${r.d.toFixed(1)}`)).toEqual([]);
  });

  it("records that Blossom's line on the solid calorie bar stays under 3:1: the bar is 3:1 on the card instead (WCAG 1.4.11 asks for one of the two)", () => {
    const c = blossomColors;
    expect(contrast(c.rim, c.caloriesBar)).toBeLessThan(3);
    expect(contrast(c.caloriesBar, c.surface)).toBeGreaterThanOrEqual(3);
  });

  it('records why dark and Blossom cannot reach 3:1 on a fill, so the exception is checked rather than assumed', () => {
    for (const name of ['dark', 'blossom'] as const) {
      const c = PALETTES[name];
      const lums = DATA.map((k) => luminance(c[k]));
      const lightest = Math.max(...lums);
      const darkest = Math.min(...lums);
      // A line lighter than every fill by 3:1 would need this luminance (above 1 is impossible).
      const needLighter = 3 * (lightest + 0.05) - 0.05;
      // A line darker than every fill by 3:1 has at most this luminance...
      const maxDarker = (darkest + 0.05) / 3 - 0.05;
      // ...and must still be 3:1 against the empty cup. In dark it cannot be; in Blossom no luminance is left at all.
      const empty = luminance(c.vesselEmpty);
      const darkerWorks = maxDarker >= 0 && Math.max(maxDarker, empty) + 0.05 >= 3 * (Math.min(maxDarker, empty) + 0.05);
      expect(needLighter, `${name}: a lighter line`).toBeGreaterThan(1);
      expect(darkerWorks, `${name}: a darker line`).toBe(false);
    }
  });

  it('keeps bar-chart tints legible: the tint is drawn at chartFill and still differs from the card', () => {
    for (const name of NAMES) {
      const c = PALETTES[name];
      expect(chartFillOpacity[name]).toBeGreaterThan(0);
      expect(chartFillOpacity[name]).toBeLessThanOrEqual(1);
      for (const k of DATA) {
        const tint = over(c[k], c.surface, chartFillOpacity[name]);
        expect(contrast(tint, c.surface), `${name} ${k} bar on a card`).toBeGreaterThanOrEqual(1.4);
        // The rim on a bar is the day's level: it must read against the card above the bar.
        expect(contrast(c.rim, c.surface)).toBeGreaterThanOrEqual(3);
      }
    }
    // Dark bars keep their colour: the tint stays at least 3.5:1 off the dark card (42% would be about 2:1, a brown).
    for (const k of DATA) expect(contrast(over(darkColors[k], darkColors.surface, chartFillOpacity.dark), darkColors.surface), `dark ${k} bar`).toBeGreaterThanOrEqual(3.5);
  });
});

describe('the palettes by name', () => {
  it('has a palette, a dark flag and a chart opacity for every theme name', () => {
    expect(Object.keys(THEME_PALETTES).sort()).toEqual([...THEME_NAMES].sort());
    expect(Object.keys(THEME_IS_DARK).sort()).toEqual([...THEME_NAMES].sort());
    expect(Object.keys(chartFillOpacity).sort()).toEqual([...THEME_NAMES].sort());
    for (const name of THEME_NAMES) {
      expect(paletteFor(name)).toBe(PALETTES[name]);
      expect(THEME_PALETTES[name]).toBe(PALETTES[name]);
    }
  });

  it('marks the dark-background palettes as dark: dark, Java and Raspberry night', () => {
    expect(THEME_NAMES.filter(isDarkTheme).sort()).toEqual(['dark', 'java', 'raspberry']);
    // The flag agrees with the paper: a dark palette has a dark page and light text.
    for (const name of THEME_NAMES) expect(luminance(PALETTES[name].bg) < luminance(PALETTES[name].text), name).toBe(isDarkTheme(name));
  });

  it('keeps the original chart opacities', () => {
    expect([chartFillOpacity.dark, chartFillOpacity.light, chartFillOpacity.blossom]).toEqual([0.7, 0.42, 0.42]);
  });

  it('gives Light for a name it does not know, so a screen always has colours', () => {
    expect(paletteFor('sepia' as ThemeName)).toBe(lightColors);
    expect(paletteFor('toString' as ThemeName)).toBe(lightColors);
    expect(isDarkTheme('sepia' as ThemeName)).toBe(false);
  });
});

/**
 * The palettes made from the owner's five colours meet the guide's full rule, with no exception:
 * every data fill and the amber at 3:1 on the card (in the per-palette block above, which keeps
 * Blossom's exception to Blossom), the level line at 3:1 against every data fill and the amber and
 * against the empty cup, a dark palette's bar tints at 3.5:1 off its card at its own chart opacity,
 * and an over mark that cannot be taken for the calorie fill.
 */
describe.each(STRICT)('%s, held to the full rule', (name) => {
  const c = PALETTES[name];

  check(name, 'the level line is 3:1 against every data fill and the amber')('the level line is 3:1 against every data fill and the amber', () => {
    expect(failures([...DATA, 'warning' as const].map((k) => ({ what: `${name} rim on ${k}`, ratio: contrast(c.rim, c[k]), min: 3 })))).toEqual([]);
  });

  it('the level line is 3:1 against the empty cup and the progress track', () => {
    expect(failures(pairs(name, ['rim'], ['vesselEmpty', 'track', 'surface', 'bg'], 3))).toEqual([]);
  });

  check(name, 'the over mark stands apart from the calorie fill')('the over mark stands apart from the calorie fill', () => {
    // The amber lip sits right on the calorie cup and the over part of a bar right on its fill:
    // at least 20 apart (CIEDE2000), more than the 15 every data colour keeps from the amber.
    expect(deltaE(c.warning, c.calories), `${name} warning vs calories`).toBeGreaterThanOrEqual(20);
  });

  it('a dark palette keeps its bar tints at 3.5:1 off its card at its own chart opacity', () => {
    const opacity = chartFillOpacity[name];
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThanOrEqual(1);
    if (!isDarkTheme(name)) return;
    const rows = [...DATA, 'warning' as const].map((k) => ({ what: `${name} ${k} bar at ${opacity}`, ratio: contrast(over(c[k], c.surface, opacity), c.surface), min: 3.5 }));
    expect(failures(rows)).toEqual([]);
  });
});

/**
 * Dark is not held to the full rule (its level line cannot be 3:1 on its pastel fills, above), but its
 * over mark is: the amber over part of a calorie bar and the amber lip of a calorie cup sit right on the
 * persimmon calorie fill, so they keep further apart than the 20 the newer palettes keep, and the over
 * part of a bar drawn at Dark's chart opacity stays apart from the calorie bar beside it. 38 and 33 are
 * about the most an amber can be from an orange whose bar is 3.5:1 on the card (a search of the
 * orange and amber hues found 40.9 and 35.4 at best); Raspberry night, with a pink cup, reaches 45.
 */
describe('dark, the over mark', () => {
  const c = darkColors;
  it('stands apart from the calorie fill: at least 38 (CIEDE2000) solid and 33 at the chart opacity', () => {
    expect(deltaE(c.warning, c.calories), 'dark warning vs calories').toBeGreaterThanOrEqual(38);
    const o = chartFillOpacity.dark;
    expect(deltaE(over(c.warning, c.surface, o), over(c.calories, c.surface, o)), 'dark warning vs calories as bars').toBeGreaterThanOrEqual(33);
  });
});

/**
 * Dark's brand is not its calorie colour: the primary (the + button, primary buttons, the coach cup's tint)
 * and the ink of a borderless control both keep well apart from the calorie fill and the calorie figures, so
 * "press here" is never read as data, and the calorie fill is calm (luminance under 0.4, where the old
 * persimmon was 0.45 and glared as a 124 px cup and a wall of bars on the near-black).
 */
describe('dark, the brand apart from the calorie data', () => {
  const c = darkColors;
  it('keeps the primary and the action ink at least 25 apart from the calorie fill and ink', () => {
    for (const k of ['primary', 'primaryInk', 'actionInk'] as const) {
      for (const d of ['calories', 'caloriesInk'] as const) expect(deltaE(c[k], c[d]), `dark ${k} vs ${d}`).toBeGreaterThanOrEqual(25);
    }
  });
  it('keeps the calorie fill calm', () => {
    expect(luminance(c.calories)).toBeLessThan(0.4);
  });
});

/**
 * The water cup poured in layers, one colour per kind of drink (src/features/drinks/LayeredVessel.tsx): water in
 * `water`, the other six kinds in their own tokens. Each layer is a data fill on the card, so 3:1 there; the level
 * line rides on whichever layer is on top, so it is 3:1 on each where the look can hold that for its data fills
 * (Light, Butter, Honey, Java, Raspberry night) and 14 apart in Dark and Blossom, as for their data fills (above). Any two kinds can
 * meet, so all seven keep 15 apart; a layer is never the amber (which means over, and a water cup is never over)
 * and keeps 12 from the calorie fill, so a juice layer is not read as calories.
 */
describe('the drink layers in the water cup', () => {
  const DRINKS = ['water', 'drinkTea', 'drinkCoffee', 'drinkMilk', 'drinkJuice', 'drinkSports', 'drinkOther'] as const;
  const LINE_ON_FILL = ['light', 'butter', 'honey', 'java', 'raspberry'] as const satisfies readonly Name[];

  it.each(NAMES)('%s: every layer 3:1 on the card, apart from the amber and the calorie fill', (name) => {
    const c = PALETTES[name];
    expect(failures(pairs(name, [...DRINKS], ['surface', 'vesselEmpty'], 3))).toEqual([]);
    for (const k of DRINKS) expect(deltaE(c.warning, c[k]), `${name} warning vs ${k}`).toBeGreaterThanOrEqual(15);
    for (const k of DRINKS.slice(1)) expect(deltaE(c.calories, c[k]), `${name} calories vs ${k}`).toBeGreaterThanOrEqual(12);
  });

  it.each(NAMES)('%s: the seven kinds at least 15 apart, so two layers that meet are told apart', (name) => {
    const c = PALETTES[name];
    const close: string[] = [];
    for (let i = 0; i < DRINKS.length; i++) {
      for (let j = i + 1; j < DRINKS.length; j++) {
        const d = deltaE(c[DRINKS[i]], c[DRINKS[j]]);
        if (d < 15) close.push(`${name} ${DRINKS[i]} and ${DRINKS[j]}: ${d.toFixed(1)}`);
      }
    }
    expect(close).toEqual([]);
  });

  it.each(LINE_ON_FILL)('%s: the level line 3:1 on every layer', (name) => {
    const c = PALETTES[name];
    expect(failures(DRINKS.map((k) => ({ what: `${name} rim on ${k}`, ratio: contrast(c.rim, c[k]), min: 3 })))).toEqual([]);
  });

  it.each(['dark', 'blossom'] as const)('%s: the level line at least 14 apart from every layer (CIEDE2000)', (name) => {
    const c = PALETTES[name];
    const merged = DRINKS.map((k) => ({ k, d: deltaE(c.rim, c[k]) })).filter((r) => r.d < 14);
    expect(merged.map((r) => `${name} rim and ${r.k}: ${r.d.toFixed(1)}`)).toEqual([]);
  });
});

describe("Google's sign-in button", () => {
  // Its colours are Google's (tokens.ts, GOOGLE_LIGHT and GOOGLE_DARK), chosen by the paper's darkness, never by a branch in code.
  it("uses Google's Light button on the light papers and its Dark button on Dark, Java and Raspberry night", () => {
    for (const name of NAMES) {
      const c = PALETTES[name];
      expect([c.googleFill, c.googleEdge, c.googleText], name).toEqual(isDarkTheme(name) ? ['#131314', '#8E918F', '#E3E3E3'] : ['#FFFFFF', '#747775', '#1F1F1F']);
    }
  });

  it('keeps its label at 4.5:1 and its edge at 3:1 on the page and the card it sits on', () => {
    for (const name of NAMES) {
      const c = PALETTES[name];
      expect(contrast(c.googleText, c.googleFill), `${name} label`).toBeGreaterThanOrEqual(4.5);
      // The edge draws the button: it must read against its own fill and against what is around it.
      expect(contrast(c.googleEdge, c.googleFill), `${name} edge on its fill`).toBeGreaterThanOrEqual(3);
      for (const ground of ['bg', 'surface'] as const) expect(contrast(c.googleEdge, c[ground]), `${name} edge on ${ground}`).toBeGreaterThanOrEqual(3);
    }
  });
});

/**
 * The coach's cup (src/features/coach/CoachMark.tsx, its fill from `coachMarkFill`): a tint of the
 * primary with the level line on top, on the page. The line 3:1 on the fill and the fill 3:1 on the
 * page in every palette but Blossom, whose line is under 9:1 on its page, so no fill can hold both;
 * there the two stay above 2:1 each and the cup's outline (3:1 on the page, above) draws its shape.
 */
describe("the coach's cup", () => {
  it.each(NAMES)('%s: the level line on the fill and the fill on the page', (name) => {
    const c = PALETTES[name];
    const f = coachMarkFill(c, chartFillOpacity[name]);
    const rim = contrast(c.rim, f.color);
    const page = contrast(f.color, c.bg);
    if (name === 'blossom') {
      expect(contrast(c.rim, c.bg)).toBeLessThan(9);
      expect(Math.min(rim, page), 'blossom, both as even as they go').toBeGreaterThanOrEqual(2);
      return;
    }
    expect(failures([
      { what: `${name} rim on the coach cup`, ratio: rim, min: 3 },
      { what: `${name} coach cup on bg`, ratio: page, min: 3 },
    ])).toEqual([]);
  });
});

/**
 * The plan's allowance cups (src/features/plan/PlanCup.tsx, filled with the AI cup's fill) stand on
 * the comparison card itself (src/features/plan/AllowanceTable.tsx), never on a tint: the Plus column
 * is set apart by a hairline, because on surfaceAlt the outline and the fill fell under 3:1 in
 * Blossom, Butter and Honey. On the card the outline is 3:1 everywhere and the fill 3:1 in every
 * palette but Blossom, where no fill can hold the level line and the page both (the coach's cup,
 * above) and the outline draws the shape.
 */
describe("the plan's allowance cups on the card", () => {
  it.each(NAMES)('%s: the outline and the fill on surface', (name) => {
    const c = PALETTES[name];
    const fill = coachMarkFill(c, chartFillOpacity[name]).color;
    const rows = [{ what: `${name} vesselEdge on surface`, ratio: contrast(c.vesselEdge, c.surface), min: 3 }];
    if (name === 'blossom') {
      expect(contrast(fill, c.surface), 'blossom, the fill as far as it goes').toBeGreaterThanOrEqual(2);
    } else {
      rows.push({ what: `${name} allowance fill on surface`, ratio: contrast(fill, c.surface), min: 3 });
    }
    expect(failures(rows)).toEqual([]);
  });
});

/**
 * A friend's initials tile (src/features/friends/PersonMark): six soft tints, one per person by a hash of their id.
 * The initials are `avatarInk` on each, 4.5:1 or more; the six stand at least 10 apart (CIEDE2000) so two people
 * side by side are told apart, and each at least 5 from the card it sits on, so the tile reads as a tile. An invite's
 * QR code is dark modules on a light paper in every look, at least 7:1, so a phone camera reads it.
 */
describe('friend avatars and the invite QR code', () => {
  const TINTS = ['avatar1', 'avatar2', 'avatar3', 'avatar4', 'avatar5', 'avatar6'] as const;

  it.each(NAMES)('%s: initials 4.5:1 on every tint', (name) => {
    expect(failures(pairs(name, ['avatarInk'], [...TINTS], 4.5))).toEqual([]);
  });

  it.each(NAMES)('%s: the six tints at least 10 apart, and each apart from the card', (name) => {
    const c = PALETTES[name];
    const close: string[] = [];
    for (let i = 0; i < TINTS.length; i++) {
      if (deltaE(c[TINTS[i]], c.surface) < 5) close.push(`${name} ${TINTS[i]} and the card`);
      for (let j = i + 1; j < TINTS.length; j++) {
        const d = deltaE(c[TINTS[i]], c[TINTS[j]]);
        if (d < 10) close.push(`${name} ${TINTS[i]} and ${TINTS[j]}: ${d.toFixed(1)}`);
      }
    }
    expect(close).toEqual([]);
  });

  it.each(NAMES)('%s: the QR code is dark on light, 7:1 or more', (name) => {
    const c = PALETTES[name];
    expect(luminance(c.qrInk)).toBeLessThan(luminance(c.qrPaper));
    expect(contrast(c.qrInk, c.qrPaper)).toBeGreaterThanOrEqual(7);
  });
});

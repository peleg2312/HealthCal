/**
 * The widgets' colours, one set per drawing (the light phone's and the dark phone's). Pure, tested
 * (colors.test.ts).
 *
 * - "HealthCal look" (the default): the person's look (`paletteFor`), as the app draws it.
 * - "Match my phone" (Profile, Android 12 and up): the card, its words, the hairline, the cup
 *   outlines, the bar track and the log button come from the phone's dynamic colours (Material You,
 *   read from `android.R.color.system_*` by the local module `healthcal-system-colors`); the calorie,
 *   water and macro fills, the level line, the amber and the hatch stay Pour's, so every cup means
 *   what it means in the app. Every pair is checked here at drawing time (`failedPairs`): words 4.5:1
 *   on what they sit on, every fill, the level line and the cup outline 3:1 on the card. Where one
 *   pair fails, that drawing uses the Pour colours whole, never a mix of the two.
 *
 * The glass button is the water colour laid thinly on the card (`GLASS_TINT`), with the water's level
 * line along its top, in both modes, so the glass reads as water on any card.
 */
import { contrast, over } from '@/theme/contrast';
import { isDarkTheme, paletteFor, type ThemeColors } from '@/theme/tokens';
import type { ThemeName } from '@/theme/resolve';

/** What one drawing is painted with. Every value is an opaque '#RRGGBB'. */
export interface WidgetColors {
  card: string;
  text: string;
  textSecondary: string;
  /** The hairline between the calorie and water halves. */
  hairline: string;
  calories: string;
  caloriesInk: string;
  warning: string;
  warningInk: string;
  water: string;
  protein: string;
  carbs: string;
  fat: string;
  rim: string;
  headroom: string;
  vesselEdge: string;
  vesselEmpty: string;
  dashEdge: string;
  track: string;
  /** The glass button: water on the card, its words in `glassInk`. */
  glassFill: string;
  glassInk: string;
  /** The log button and the row of four: a tonal fill and its ink. */
  actionFill: string;
  actionInk: string;
}

export type WidgetColourChoice = 'look' | 'phone';

/** The phone's tonal palettes, by name: 'accent1_100', 'neutral2_50', ... (`#RRGGBB`). */
export type SystemPalette = Record<string, string>;

/** How strongly the water colour is laid on the card for the glass button. */
export const GLASS_TINT = { light: 0.14, dark: 0.26 } as const;

const HEX = /^#[0-9a-fA-F]{6}$/;
const solid = (c: string, on: string) => (HEX.test(c) ? c.toUpperCase() : over(c, on));

/** The Pour colours of a look, flattened onto its card. */
export function pourColors(c: ThemeColors, dark: boolean): WidgetColors {
  const card = solid(c.surface, '#FFFFFF');
  const s = (x: string) => solid(x, card);
  return {
    card,
    text: s(c.text),
    textSecondary: s(c.textSecondary),
    hairline: s(c.border),
    calories: s(c.calories),
    caloriesInk: s(c.caloriesInk),
    warning: s(c.warning),
    warningInk: s(c.warningInk),
    water: s(c.water),
    protein: s(c.protein),
    carbs: s(c.carbs),
    fat: s(c.fat),
    rim: s(c.rim),
    headroom: s(c.headroom),
    vesselEdge: s(c.vesselEdge),
    vesselEmpty: card,
    dashEdge: s(c.dashEdge),
    track: s(c.track),
    glassFill: over(s(c.water), card, dark ? GLASS_TINT.dark : GLASS_TINT.light),
    glassInk: s(c.text),
    actionFill: s(c.primarySoft),
    actionInk: s(c.primaryInk),
  };
}

/** The tones the dynamic drawing reads, light then dark (Material 3's roles for a widget). */
export const DYNAMIC_ROLES = {
  light: { card: 'neutral2_10', text: 'neutral1_900', textSecondary: 'neutral2_700', hairline: 'neutral2_200', edge: 'neutral2_600', track: 'neutral2_100', actionFill: 'accent2_100', actionInk: 'accent2_900' },
  dark: { card: 'neutral2_900', text: 'neutral1_50', textSecondary: 'neutral2_200', hairline: 'neutral2_700', edge: 'neutral2_400', track: 'neutral2_800', actionFill: 'accent2_700', actionInk: 'accent2_100' },
} as const;

/** The dynamic drawing for one side, or null when the phone's palette lacks a tone it needs. */
export function dynamicColors(system: SystemPalette, dark: boolean, pour: WidgetColors): WidgetColors | null {
  const roles = DYNAMIC_ROLES[dark ? 'dark' : 'light'];
  const tone = (k: string) => (typeof system[k] === 'string' && HEX.test(system[k]) ? system[k].toUpperCase() : null);
  const picked = Object.fromEntries(Object.entries(roles).map(([role, k]) => [role, tone(k)])) as Record<keyof typeof roles, string | null>;
  if (Object.values(picked).some((v) => v === null)) return null;
  const p = picked as Record<keyof typeof roles, string>;
  return {
    ...pour,
    card: p.card,
    text: p.text,
    textSecondary: p.textSecondary,
    hairline: p.hairline,
    vesselEdge: p.edge,
    vesselEmpty: p.card,
    dashEdge: p.edge,
    track: p.track,
    glassFill: over(pour.water, p.card, dark ? GLASS_TINT.dark : GLASS_TINT.light),
    glassInk: p.text,
    actionFill: p.actionFill,
    actionInk: p.actionInk,
  };
}

/** The least contrast each pair needs: words 4.5:1, fills, the level line and outlines 3:1 on the card. */
export const PAIRS: readonly (readonly [keyof WidgetColors, keyof WidgetColors, number])[] = [
  ['text', 'card', 4.5],
  ['textSecondary', 'card', 4.5],
  ['caloriesInk', 'card', 4.5],
  ['warningInk', 'card', 4.5],
  ['glassInk', 'glassFill', 4.5],
  ['actionInk', 'actionFill', 4.5],
  ['calories', 'card', 3],
  ['water', 'card', 3],
  ['protein', 'card', 3],
  ['carbs', 'card', 3],
  ['fat', 'card', 3],
  ['warning', 'card', 3],
  ['rim', 'vesselEmpty', 3],
  ['vesselEdge', 'card', 3],
  ['dashEdge', 'card', 3],
];

/** The pairs of `w` under their least contrast, as "text/card 3.9" (empty when all pass). */
export function failedPairs(w: WidgetColors): string[] {
  return PAIRS.filter(([a, b, min]) => contrast(w[a], w[b]) < min).map(([a, b]) => `${a}/${b} ${contrast(w[a], w[b]).toFixed(2)}`);
}

export interface WidgetPalette {
  colors: WidgetColors;
  /** Where the colours came from: the phone's own, or Pour's (chosen, or used because a pair failed). */
  source: 'phone' | 'pour';
}

/** The colours of one drawing: the look `name`, and the phone's palette when the person chose it and every pair holds. */
export function widgetPalette(name: ThemeName, choice: WidgetColourChoice, system: SystemPalette | null): WidgetPalette {
  // A dark look (Dark, Java, or Dark chosen for a light phone too) takes the phone's dark roles.
  const dark = isDarkTheme(name);
  const pour = pourColors(paletteFor(name), dark);
  if (choice !== 'phone' || !system) return { colors: pour, source: 'pour' };
  const dyn = dynamicColors(system, dark, pour);
  if (!dyn || failedPairs(dyn).length) return { colors: pour, source: 'pour' };
  return { colors: dyn, source: 'phone' };
}

export interface WidgetPalettes {
  light: WidgetPalette;
  dark: WidgetPalette;
}

/** Both drawings' colours, for the looks the widget draws on a light and a dark phone. */
export function widgetPalettes(themes: { light: ThemeName; dark: ThemeName }, choice: WidgetColourChoice, system: SystemPalette | null): WidgetPalettes {
  return { light: widgetPalette(themes.light, choice, system), dark: widgetPalette(themes.dark, choice, system) };
}

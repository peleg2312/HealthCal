/**
 * The widgets' colours: the look's own by default; on "Match my phone" the card, its words, the cup
 * outlines and the buttons from the phone's dynamic colours, the fills and the level line Pour's,
 * and every pair checked (words 4.5:1, fills and outlines 3:1 on the card) or the look whole.
 * The choice itself is kept on the device only.
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { contrast } from '@/theme/contrast';
import { paletteFor } from '@/theme/tokens';
import { THEME_NAMES } from '@/theme/resolve';

import { control } from '../../../test/stubs/async-storage';
import { colourChoiceNow, loadColourChoice, onColourChoice, parseColourChoice, resetColourChoiceForTests, setColourChoice, WIDGET_COLOURS_KEY } from './colourChoice';
import { DYNAMIC_ROLES, dynamicColors, failedPairs, PAIRS, pourColors, widgetPalette, widgetPalettes, type SystemPalette } from './colors';

/** A sage wallpaper's tonal palettes, as a Pixel reports them (the tones the widget reads). */
const SAGE: SystemPalette = {
  neutral2_10: '#FAFCF2',
  neutral2_50: '#EEF1E6',
  neutral1_900: '#1A1C17',
  neutral2_700: '#44483E',
  neutral2_200: '#C4C8BA',
  neutral2_600: '#5C6155',
  neutral2_100: '#E0E4D6',
  accent2_100: '#D9E7CB',
  accent2_900: '#131F0D',
  neutral2_900: '#1E241B',
  neutral1_50: '#F0F1E9',
  neutral2_400: '#8E9286',
  neutral2_800: '#2E312A',
  accent2_700: '#3C4B33',
};

describe('the colours of a drawing', () => {
  it('the look: Pour’s own colours, flattened to opaque colours on its card', () => {
    for (const name of THEME_NAMES) {
      const c = widgetPalette(name, 'look', SAGE);
      expect(c.source).toBe('pour');
      expect(c.colors.card).toBe(paletteFor(name).surface.toUpperCase());
      for (const v of Object.values(c.colors)) expect(v).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('Match my phone: the card, words and buttons from the phone, the fills and the level line Pour’s', () => {
    const light = widgetPalette('light', 'phone', SAGE);
    expect(light.source).toBe('phone');
    expect(light.colors).toMatchObject({ card: '#FAFCF2', text: '#1A1C17', textSecondary: '#44483E', actionFill: '#D9E7CB', actionInk: '#131F0D', vesselEmpty: '#FAFCF2' });
    const pour = pourColors(paletteFor('light'), false);
    for (const k of ['calories', 'caloriesInk', 'water', 'protein', 'carbs', 'fat', 'rim', 'warning', 'headroom'] as const) expect(light.colors[k]).toBe(pour[k]);
    // A dark look takes the phone's dark roles.
    expect(widgetPalette('dark', 'phone', SAGE).colors.card).toBe('#1E241B');
    expect(widgetPalettes({ light: 'light', dark: 'dark' }, 'phone', SAGE).dark.source).toBe('phone');
  });

  it('every pair it draws holds: words 4.5:1, fills, the level line and the outlines 3:1', () => {
    for (const name of THEME_NAMES) {
      const p = widgetPalette(name, 'phone', SAGE);
      if (p.source !== 'phone') continue;
      for (const [a, b, min] of PAIRS) expect(contrast(p.colors[a], p.colors[b]), `${name} ${a}/${b}`).toBeGreaterThanOrEqual(min);
    }
  });

  it('one pair that fails, or a missing tone, or no palette at all: the look whole, never a mix', () => {
    const pale = { ...SAGE, neutral2_700: '#B8BCAF' };
    expect(failedPairs(dynamicColors(pale, false, pourColors(paletteFor('light'), false))!)).toEqual([expect.stringMatching(/^textSecondary\/card/)]);
    expect(widgetPalette('light', 'phone', pale).source).toBe('pour');
    const { neutral2_10: _gone, ...missing } = SAGE;
    expect(dynamicColors(missing, false, pourColors(paletteFor('light'), false))).toBeNull();
    expect(widgetPalette('light', 'phone', missing).source).toBe('pour');
    expect(widgetPalette('light', 'phone', null).source).toBe('pour');
    // Blossom's tickle-pink cup is under 3:1 on any card: it keeps its own look.
    expect(widgetPalette('blossom', 'phone', SAGE).source).toBe('pour');
  });

  it('reads only the tones the native module answers', () => {
    const tones = new Set(Object.values(DYNAMIC_ROLES).flatMap((r) => Object.values(r)));
    for (const t of tones) expect(t).toMatch(/^(accent[12]|neutral[12])_(10|50|100|200|400|600|700|800|900)$/);
  });
});

describe('the choice', () => {
  beforeEach(() => resetColourChoiceForTests());

  it('is the look until chosen, kept on the device under its own key, and told to listeners', async () => {
    expect(parseColourChoice('phone')).toBe('phone');
    expect(parseColourChoice('dynamic')).toBe('look');
    expect(parseColourChoice(null)).toBe('look');
    expect(await loadColourChoice()).toBe('look');
    const heard: string[] = [];
    const off = onColourChoice((c) => heard.push(c));
    await setColourChoice('phone');
    expect(colourChoiceNow()).toBe('phone');
    expect(heard).toEqual(['phone']);
    off();
    resetColourChoiceForTests();
    expect(await loadColourChoice()).toBe('phone');
    expect(WIDGET_COLOURS_KEY).toBe('healthcal.widgetColours');
  });

  it('a read that fails is the look', async () => {
    control.failReads = true;
    expect(await loadColourChoice()).toBe('look');
    control.failReads = false;
  });
});

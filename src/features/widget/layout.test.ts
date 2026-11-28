/**
 * The widgets' layouts at every size a launcher gives them, from 2 x 1 to 4 x 4, on four phones'
 * grids, at the font sizes 100%, 115%, 130% and 200%: every line fits its box at the size it is drawn
 * (nothing is ever cut), the parts fit the height, and taller sizes show more.
 *
 * The grids, in dp for n columns and m rows:
 * - Android's sizing guide, portrait: (73n − 16) x (118m − 16), the narrowest common cells.
 * - A 412 dp phone (a Pixel at its default display size, 5 columns): 74n − 1 x 98m (4 x 2 is 295 x 196).
 * - The owner's Pixel 10, from its screenshot: 66.25n x 88m (4 x 2 is 265 x 176).
 * - A Pixel's launcher as the expert's mock-ups measured it: 90.5n x 106m (4 x 2 is 362 x 212).
 * - Android's guide, landscape: (142n − 15) x (66m − 15), wide and short (two rows and up).
 * The day widget's least size is 2 x 2 (minHeight 110 dp), the water widget's 2 x 1 (40 dp).
 */
import { describe, expect, it } from 'vitest';

import { defaultGlass, formatWaterLeft, waterOfGoal } from '@/features/today/volume';
import { formatNumber, formatVolume } from '@/lib/units';
import type { UnitSystem } from '@/types';

import {
  DAY_MIN_WIDTH,
  dayLayout,
  glanceLayout,
  messageLayout,
  todayLayout,
  waterLayout,
  type DayLayout,
  type DayTexts,
  type GlanceTexts,
  type LineBox,
  type WaterTexts,
} from './layout';
import { waterParts } from './model';
import * as W from './words';

const SCALES = [1, 1.15, 1.3, 2];

type Grid = (n: number, m: number) => [number, number];
const GRIDS: Record<string, Grid> = {
  guide: (n, m) => [73 * n - 16, 118 * m - 16],
  '412 dp phone': (n, m) => [74 * n - 1, 98 * m],
  "owner's Pixel 10": (n, m) => [66.25 * n, 88 * m],
  'Pixel mock-up': (n, m) => [90.5 * n, 106 * m],
  landscape: (n, m) => [142 * n - 15, 66 * m - 15],
};
const COLS = [2, 3, 4];
const ROWS = [1, 2, 3, 4];

interface Day {
  remaining: number;
  eaten: number;
  budget: number;
  ml: number;
  goal: number;
  units?: UnitSystem;
  added?: boolean;
  empty?: boolean;
  meal?: 'breakfast' | 'lunch' | 'dinner' | 'snack' | null;
  streak?: number;
}

const glassOf = (units: UnitSystem) => defaultGlass(units === 'metric' ? [150, 250, 500] : [237, 355, 473]);

/** The words for a day, built by the widget's own word functions. */
function dayTexts(o: Day): DayTexts {
  const units = o.units ?? 'metric';
  const glass = glassOf(units);
  const parts = waterParts(o.ml, o.goal, units);
  const meal = o.meal === undefined ? 'breakfast' : o.meal;
  return {
    header: W.HEADER_TODAY,
    date: W.widgetDate('2026-11-25'),
    figure: formatNumber(Math.abs(o.remaining)),
    word: W.kcalWord(o.remaining < 0),
    eaten: o.empty ? W.NOTHING_LOGGED : W.eatenLine(o.eaten, o.budget),
    ...parts,
    waterWord: W.waterCaption(o.ml >= o.goal),
    waterLine: waterOfGoal(o.ml, o.goal, units),
    glass: o.added ? [W.undoLabel(glass, units), W.UNDO_WORD] : [W.glassLabel(glass, units)],
    log: [W.logLabel(meal), W.LOG_SHORT],
    search: W.SEARCH_WORD,
    photo: W.PHOTO_WORD,
    repeat: W.REPEAT_WORD,
    empty: !!o.empty,
    macros: [
      { name: 'Protein', value: W.macroValue(62, 152) },
      { name: 'Carbs', value: W.macroValue(140, 240) },
      { name: 'Fat', value: W.macroValue(41, 70) },
    ],
    week: { letters: [...W.WEEK_LETTERS], today: 5 },
    streak: o.streak === 0 ? null : { figure: W.streakFigure(o.streak ?? 33), word: W.STREAK_WORD },
    meals: [
      { name: 'Breakfast', value: W.mealValue(446) },
      { name: 'Lunch', value: W.mealValue(773) },
      { name: 'Dinner', value: W.mealValue(null) },
      { name: 'Snacks', value: W.mealValue(null) },
    ],
  };
}

function glanceTexts(o: Day): GlanceTexts {
  return { header: W.HEADER_CALORIES, figure: formatNumber(Math.abs(o.remaining)), units: `kcal ${W.kcalWord(o.remaining < 0)}`, of: W.ofBudget(o.budget) };
}

function waterTexts(o: Day): WaterTexts {
  const units = o.units ?? 'metric';
  const glass = glassOf(units);
  const parts = waterParts(o.ml, o.goal, units);
  return {
    header: W.HEADER_WATER,
    amount: parts.amount,
    unit: parts.unit,
    sub: [W.waterSubLine(parts.ofGoal, formatWaterLeft(o.ml, o.goal, units), o.ml >= o.goal), parts.ofGoal],
    glass: o.added ? [W.undoLabel(glass, units), W.UNDO_WORD] : [W.glassLabel(glass, units)],
  };
}

const DAYS: Record<string, Day> = {
  'the demo day': { remaining: 941, eaten: 1219, budget: 2160, ml: 1480, goal: 3300 },
  "the owner's day": { remaining: 2239, eaten: 782, budget: 3020, ml: 213, goal: 2900, meal: 'lunch' },
  'a glass just added': { remaining: 941, eaten: 1219, budget: 2160, ml: 1730, goal: 3300, added: true },
  'nothing logged yet, breakfast leads': { remaining: 2160, eaten: 0, budget: 2160, ml: 0, goal: 3300, empty: true },
  'above the budget, water reached': { remaining: -1130, eaten: 3290, budget: 2160, ml: 3380, goal: 3300, meal: 'dinner' },
  'imperial': { remaining: 941, eaten: 1219, budget: 2160, ml: 1183, goal: 3312, units: 'imperial', meal: null },
  'long figures': { remaining: -9320, eaten: 11480, budget: 2160, ml: 12500, goal: 3300, streak: 412 },
};

/** Every line in its box, and the whole within the widget's height. */
function expectWhole(lines: LineBox[], used: number, height: number, where: string) {
  for (const l of lines) expect(l.width, `${where}: "${l.text}" ${l.width.toFixed(1)} in ${l.room.toFixed(1)}`).toBeLessThanOrEqual(l.room + 0.01);
  expect(used, `${where}: ${used.toFixed(1)} of ${height}`).toBeLessThanOrEqual(height + 0.01);
}

describe('the day widget', () => {
  for (const [grid, size] of Object.entries(GRIDS)) {
    it(`fits whole at every size from its least to 4 x 4 and every font size: ${grid}`, () => {
      for (const n of COLS) {
        for (const m of ROWS) {
          const [w, h] = size(n, m);
          if (h < 110) continue; // below its least height the launcher never draws it
          for (const s of SCALES) {
            for (const [name, day] of Object.entries(DAYS)) {
              const L = todayLayout(w, h, s, dayTexts(day), glanceTexts(day));
              const where = `${grid} ${n} x ${m} (${w} x ${h}) at ${s}, ${name}`;
              expect(L.fits, where).toBe(true);
              expectWhole(L.lines, L.used, h, where);
            }
          }
        }
      }
    });
  }

  it('4 x 2: the header, the figure with "eaten of", the water beside it and two 48 dp buttons', () => {
    const L = dayLayout(362, 212, 1, dayTexts(DAYS['the demo day']))!;
    expect(L.header?.title.text).toBe('Today');
    expect(L.header?.date?.text).toBe('Wed, Nov 25');
    expect(L.hero.figure.size).toBe(44);
    expect(L.hero.eaten?.text).toBe('1,219 eaten of 2,160');
    expect(L.hero.water).toBe('beside');
    expect(L.actions.style).toBe('two');
    expect(L.actions.buttons.map((b) => b.label.text)).toEqual(['+ 250 ml', 'Log breakfast']);
    expect(L.actions.buttons.every((b) => b.h >= 48)).toBe(true);
    expect(L.macros).toBeNull();
  });

  it('nothing logged yet: the log button leads', () => {
    const L = dayLayout(362, 212, 1, dayTexts(DAYS['nothing logged yet, breakfast leads']))!;
    expect(L.actions.buttons.map((b) => b.key)).toEqual(['log', 'glass']);
    expect(L.hero.eaten?.text).toBe('Nothing logged yet');
  });

  it('the Undo takes the glass button’s place, and its shorter word where the long one does not fit', () => {
    const L = dayLayout(362, 212, 1, dayTexts(DAYS['a glass just added']))!;
    expect(L.actions.buttons[0].label.text).toBe('Undo 250 ml');
    const narrow = dayLayout(203, 220, 1, dayTexts(DAYS['a glass just added']))!;
    expect(['Undo 250 ml', 'Undo']).toContain(narrow.actions.buttons[0].label.text);
  });

  it('4 x 3 adds the macros, the week with the streak and the row of four; 4 x 4 adds the meals', () => {
    const tall = dayLayout(362, 318, 1, dayTexts(DAYS['the demo day']))!;
    expect(tall.macros).not.toBeNull();
    expect(tall.week?.streak?.figure.text).toBe('33 days');
    expect(tall.actions.style).toBe('four');
    expect(tall.actions.buttons.map((b) => b.label.text)).toEqual(['+ 250 ml', 'Search', 'Photo', 'Repeat']);
    expect(tall.actions.buttons.every((b) => b.h >= 48)).toBe(true);
    expect(tall.meals).toBeNull();
    const tallest = dayLayout(362, 424, 1, dayTexts(DAYS['the demo day']))!;
    expect(tallest.meals?.cols.map((c) => c.value.text)).toEqual(['446 kcal', '773 kcal', 'Add', 'Add']);
    // On the guide's narrow cells the row of four gives way to the two buttons before the week does.
    const guide = dayLayout(276, 338, 1, dayTexts(DAYS['the demo day']))!;
    expect(guide.macros).not.toBeNull();
    expect(guide.week).not.toBeNull();
  });

  it('at a large font size what is given up goes whole, never cut', () => {
    const L = dayLayout(362, 212, 2, dayTexts(DAYS['the demo day']))!;
    expect(L.fits).toBe(true);
    for (const b of L.actions.buttons) expect(b.h).toBeGreaterThanOrEqual(48);
  });

  it('wide and short (sideways): the two buttons stand beside the figures', () => {
    const L = dayLayout(553, 117, 1, dayTexts(DAYS['the demo day']))!;
    expect(L.actions.style).toBe('beside');
  });

  it('narrower than the day: the calories glance', () => {
    expect(dayLayout(DAY_MIN_WIDTH - 1, 220, 1, dayTexts(DAYS['the demo day']))).toBeNull();
    const G = todayLayout(130, 220, 1, dayTexts(DAYS['the demo day']), glanceTexts(DAYS['the demo day']));
    expect(G.kind).toBe('glance');
    if (G.kind !== 'glance') return;
    expect(G.header?.title.text).toBe('Calories');
    expect(G.units.text).toBe('kcal left');
    expect(G.of?.text).toBe('of 2,160');
    expect(G.cup).not.toBeNull();
    // Below its least size it is drawn sparest, marked as not fitting.
    expect(glanceLayout(60, 60, 1, glanceTexts(DAYS['the demo day'])).fits).toBe(false);
  });
});

describe('the water widget', () => {
  for (const [grid, size] of Object.entries(GRIDS)) {
    it(`fits whole at every size from 2 x 1 to 4 x 4 and every font size: ${grid}`, () => {
      for (const n of COLS) {
        for (const m of ROWS) {
          const [w, h] = size(n, m);
          if (h < 60) continue; // a landscape row is shorter than any 48 dp button with its card
          for (const s of SCALES) {
            for (const [name, day] of Object.entries(DAYS)) {
              const L = waterLayout(w, h, s, waterTexts(day));
              const where = `${grid} ${n} x ${m} (${w} x ${h}) at ${s}, ${name}`;
              expect(L.fits, where).toBe(true);
              expect(L.button.h, where).toBeGreaterThanOrEqual(48);
              expectWhole(L.lines, L.used, h, where);
            }
          }
        }
      }
    });
  }

  it('2 x 2: the header, the cup with "1.48 L" and "of 3.3 L · 1.82 L left", the glass across the foot', () => {
    const L = waterLayout(181, 212, 1, waterTexts(DAYS['the demo day']));
    expect(L.style).toBe('tall');
    expect(L.header?.title.text).toBe('Water');
    expect(L.cup).not.toBeNull();
    expect(`${L.amount.text} ${L.unit.text}`).toBe('1.48 L');
    expect(L.sub?.text).toBe('of 3.3 L · 1.82 L left');
    expect(L.button.label.text).toBe('+ 250 ml');
  });

  it('2 x 1: one row, the glass kept whole, the figures and the cup given up first', () => {
    const L = waterLayout(181, 106, 1, waterTexts(DAYS['the demo day']));
    expect(L.style).toBe('row');
    expect(L.figures).toBe(true);
    expect(L.button.label.text).toBe('+ 250 ml');
    const owner = waterLayout(132.5, 88, 1, waterTexts(DAYS['the demo day']));
    expect(owner.fits).toBe(true);
    expect(owner.button.label.text).toBe('+ 250 ml');
  });

  it('a reached goal is said plainly in the line under the amount', () => {
    const L = waterLayout(240, 212, 1, waterTexts(DAYS['above the budget, water reached']));
    expect(L.sub?.text).toBe('of 3.3 L · goal reached');
    // Narrower, the cup stays and the line is the short one: the brim line says the goal is reached.
    expect(waterLayout(181, 212, 1, waterTexts(DAYS['above the budget, water reached'])).sub?.text).toBe('of 3.3 L');
  });
});

describe('the message', () => {
  it('fits with its button where there is room, and without it on one row', () => {
    for (const [w, h] of [
      [362, 212],
      [265, 176],
      [132.5, 176],
      [181, 106],
      [132.5, 88],
    ] as const) {
      for (const s of SCALES) {
        for (const [title, line, button] of [
          [W.SETUP_TITLE, W.SETUP_LINE, W.SETUP_BUTTON],
          [W.OPEN_TITLE, W.OPEN_LINE, W.OPEN_BUTTON],
          [W.NOT_SAVED_TITLE, W.NOT_SAVED_LINE, W.OPEN_BUTTON],
        ]) {
          const M = messageLayout(w, h, s, title, line, button);
          expect(M.fits, `${w} x ${h} at ${s}: ${title}`).toBe(true);
          expectWhole(M.lines, M.used, h, `${w} x ${h} at ${s}: ${title}`);
        }
      }
    }
    expect(messageLayout(362, 212, 1, W.SETUP_TITLE, W.SETUP_LINE, W.SETUP_BUTTON).button?.label.text).toBe('Set up');
  });
});

describe('the words the layout measures', () => {
  it('keep a volume whole on one line ("1.48 of 3.3 L" is one box)', () => {
    expect(waterOfGoal(1480, 3300, 'metric')).toBe('1.48 of 3.3 L');
    expect(formatVolume(355, 'imperial')).toBe('12 fl oz');
    const L: DayLayout = dayLayout(276, 220, 1, dayTexts(DAYS['the demo day']))!;
    if (L.under) expect(L.under.line.text).toBe('1.48 of 3.3 L');
  });
});

/**
 * The widget's words: the examples, and across a grid of inputs no "!", no "over", no word from the
 * morning page's banned list, no unit abbreviation in a spoken label, sentence case.
 */
import { describe, expect, it } from 'vitest';

import * as W from './words';

const BANNED = /\b(over|bad|fail|failed|failure|cheat|cheated|should|guilty|lazy|great|amazing|well done|keep it up|too much|missed your|goal missed|over budget|make up|unfortunately|oops|sorry|upgrade|unlock|premium)\b/i;
const SHORT_UNITS = /\d\s?(kcal|ml|L|fl oz|g)\b/;

function everyString(): { drawn: string[]; spoken: string[] } {
  const drawn: string[] = [];
  const spoken: string[] = [];
  for (const units of ['metric', 'imperial'] as const) {
    for (const ml of [150, 237, 250, 355, 500, 1000]) {
      drawn.push(W.glassLabel(ml, units), W.addedCaption(ml, units));
      // The glass and its Undo are controls: their names hold their drawn words (WCAG 2.5.3), checked below.
    }
  }
  for (const [remaining, eaten, budget, added] of [
    [941, 1219, 2160, 0],
    [-130, 2290, 2160, 0],
    [0, 2160, 2160, 290],
    [2450, 0, 2450, 290],
    [-9320, 11480, 2160, 0],
  ]) {
    drawn.push(W.eatenLine(eaten, budget), W.kcalWord(remaining < 0));
    spoken.push(W.kcalSpoken(remaining, eaten, budget, added));
  }
  for (const reached of [false, true]) {
    drawn.push(W.waterCaption(reached));
    spoken.push(W.waterSpoken('1.48 of 3.3 L', reached), W.waterSpoken('40 of 112 fl oz', reached));
  }
  for (const meal of ['breakfast', 'lunch', 'dinner', 'snack', null] as const) {
    drawn.push(W.logLabel(meal));
    spoken.push(W.logSpoken(meal), W.searchSpoken(meal), W.photoSpoken(meal));
    if (meal) spoken.push(W.repeatSpoken(meal), W.mealSpoken(meal, 446), W.mealSpoken(meal, null));
  }
  for (const [e, g] of [[62, 152], [152, 152], [300, 70]]) {
    drawn.push(W.macroValue(e, g));
    spoken.push(W.macroSpoken('Protein', e, g, 'reach'), W.macroSpoken('Fat', e, g, 'limit'));
  }
  for (const n of [1, 33, 412]) {
    drawn.push(W.streakFigure(n));
    spoken.push(W.streakSpoken(n));
  }
  spoken.push(
    W.weekSpoken([
      { state: 'past', eaten: 2500, budget: 2160 },
      { state: 'before', eaten: 0, budget: 0 },
      { state: 'today', eaten: 446, budget: 2160 },
      { state: 'future', eaten: 0, budget: 0 },
    ]),
    W.DIARY_SPOKEN,
    W.waterRootSpoken('2026-11-25', W.waterSpoken('1.48 of 3.3 L', false)),
    W.kcalSpoken(2160, 0, 2160, 0, true),
  );
  drawn.push(W.waterSubLine('of 3.3 L', '1.82 L', false), W.waterSubLine('of 3.3 L', '0 ml', true), W.ofBudget(2160), W.mealValue(446), W.mealValue(null), W.undoLabel(250, 'metric'));
  drawn.push(W.HEADER_TODAY, W.HEADER_CALORIES, W.HEADER_WATER, W.NOTHING_LOGGED, W.SEARCH_WORD, W.PHOTO_WORD, W.REPEAT_WORD, W.DIARY_WORD, W.ADD_WORD, W.LOG_SHORT, W.SETUP_BUTTON, W.OPEN_BUTTON);
  drawn.push(W.COLOURS_TITLE, W.COLOURS_LOOK, W.COLOURS_LOOK_LINE, W.COLOURS_PHONE, W.COLOURS_PHONE_LINE);
  drawn.push(W.widgetDate('2026-11-25'), W.SETUP_TITLE, W.SETUP_LINE, W.OPEN_TITLE, W.OPEN_LINE, W.NOT_SAVED_TITLE, W.NOT_SAVED_LINE, W.UNDO_WORD);
  drawn.push(W.WATER_ROW_TITLE, W.WATER_ROW_LINE, W.ROW_TITLE, W.ROW_LINE, W.ROW_PLACED, W.ROW_HOW_TO_ADD, W.ROW_HOW_TO_ADD_SHORT);
  spoken.push(W.messageSpoken(W.SETUP_TITLE, W.SETUP_LINE), W.rootSpoken('2026-11-25', W.kcalSpoken(941, 1219, 2160, 0), W.waterSpoken('1.48 of 3.3 L', false)));
  return { drawn, spoken };
}

describe('the widget words', () => {
  it('say the figures as Today says them', () => {
    expect(W.widgetDate('2026-11-25')).toBe('Wed, Nov 25');
    expect(W.eatenLine(1219, 2160)).toBe('1,219 eaten of 2,160');
    expect(W.kcalWord(false)).toBe('left');
    expect(W.kcalWord(true)).toBe('above');
    expect(W.kcalSpoken(-130, 2290, 2160, 0)).toBe("130 kilocalories above the day's budget. 2,290 eaten of a 2,160 kilocalorie budget. Open Today");
    expect(W.glassLabel(250, 'metric')).toBe('+ 250 ml');
    expect(W.glassLabel(355, 'imperial')).toBe('+ 12 fl oz');
    expect(W.glassSpoken(250, 'metric')).toBe('Add 250 ml of water');
    expect(W.undoSpoken(355, 'imperial')).toBe('Undo 12 fl oz of water');
    expect(W.addedCaption(250, 'metric')).toBe('250 ml added');
    expect(W.waterSpoken('1.48 of 3.3 L', false)).toBe('Water, 1.48 of 3.3 litres. Open Water');
    expect(W.rootSpoken('2026-11-25', W.kcalSpoken(941, 1219, 2160, 0), W.waterSpoken('1.48 of 3.3 L', true))).toBe(
      'HealthCal, Wed, Nov 25. 941 kilocalories left. 1,219 eaten of a 2,160 kilocalorie budget. Water, 1.48 of 3.3 litres, goal reached.',
    );
  });

  it('no "!", no "over", no banned word, sentence case, in every string', () => {
    const { drawn, spoken } = everyString();
    for (const s of [...drawn, ...spoken]) {
      expect(s, s).not.toMatch(BANNED);
      expect(s, s).not.toContain('!');
      // Sentence case: every line starts with a capital, a figure or a sign ("left" and "above" sit under "kcal";
      // "of 2,160", "of 3.3 L · ..." and "logging streak" sit under a figure).
      if (!['left', 'above', W.STREAK_WORD].includes(s) && !s.startsWith('of ')) expect(s.charAt(0), s).not.toMatch(/[a-z]/);
    }
  });

  it('spoken labels say their units in full, except a control that shows them (its name starts with its drawn words)', () => {
    for (const s of everyString().spoken) {
      if (/^(Breakfast|Lunch|Dinner|Snacks), [\d,]+ kcal\./.test(s)) continue;
      expect(s, s).not.toMatch(SHORT_UNITS);
    }
  });

  it('the new buttons are named by what they show, then where they go', () => {
    expect(W.logLabel('lunch')).toBe('Log lunch');
    expect(W.logLabel('snack')).toBe('Log snacks');
    expect(W.logLabel(null)).toBe('Log food');
    expect(W.logSpoken('lunch')).toBe('Log lunch. Open food search for lunch');
    expect(W.photoSpoken('dinner')).toBe('Photo. AI estimate from a photo, for dinner');
    expect(W.repeatSpoken('breakfast')).toBe("Repeat. Open the diary to repeat yesterday's breakfast");
    expect(W.mealSpoken('lunch', null)).toBe('Lunch, Add. Open food search for lunch');
    expect(W.undoLabel(250, 'metric')).toBe('Undo 250 ml');
    expect(W.macroSpoken('Fat', 80, 70, 'limit')).toBe('Fat, 80 of 70 grams, above');
    expect(W.macroSpoken('Protein', 160, 152, 'reach')).toBe('Protein, 160 of 152 grams, goal reached');
    expect(W.waterSubLine('of 3.3 L', '1.82 L', false)).toBe('of 3.3 L · 1.82 L left');
    expect(W.streakFigure(1)).toBe('1 day');
  });
  it('name the glass and its Undo by the words they show (label in name)', () => {
    for (const units of ['metric', 'imperial'] as const) {
      for (const ml of [150, 237, 250, 355, 500, 1000]) {
        const drawn = W.glassLabel(ml, units).replace(/^\+ /, '');
        expect(W.glassSpoken(ml, units)).toContain(drawn);
        expect(W.undoSpoken(ml, units)).toContain(drawn);
      }
    }
  });
});

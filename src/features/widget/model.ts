/**
 * What the home-screen widgets show, from the store's state and the date: a pure function, so every
 * figure is tested (model.test.ts) and the drawings (`TodayWidget.tsx`, `WaterWidget.tsx`) only
 * place them. The numbers are the ones Today shows for the same day (`computeDay`): calories left of
 * the budget (or above it), eaten of the budget, the macros against their goals, the day's water
 * against its goal, the one-tap glass of `defaultGlass`; the week's cups, the logging streak
 * (`computeConsistency`, which forgives a missed day) and each meal's calories for the taller sizes.
 * Before set-up is finished there is nothing to count.
 *
 * The buttons that are not the glass only open the app at a screen (food search for the meal of the
 * hour, the photo estimate, the diary at that meal): the widget's task never writes food.
 */
import { hasFoodLogged } from '@/features/drinks/via';
import { mealRepeat } from '@/features/settings/reminderPlanner';
import { defaultGlass, formatWaterLeft, waterOfGoal } from '@/features/today/volume';
import { addDays, startOfWeek } from '@/lib/dates';
import { MEALS, mealForTime } from '@/lib/nutrition';
import { formatNumber, formatVolume } from '@/lib/units';
import type { Store } from '@/store';
import { computeConsistency, computeDay, computeEnergyModel, foodLoggedDates, live, type DaySummary } from '@/store/selectors';
import { themeNameFor, type ThemeName } from '@/theme/resolve';
import type { ISODate, MealType, Profile } from '@/types';

import type { RecentGlass } from './glass';
import type { DayTexts, GlanceTexts, WaterTexts } from './layout';
import { mealUri, PHOTO_URI, SEARCH_URI, diaryUri } from './name';
import {
  DIARY_SPOKEN,
  DIARY_WORD,
  eatenLine,
  glassLabel,
  glassSpoken,
  HEADER_CALORIES,
  HEADER_TODAY,
  HEADER_WATER,
  kcalSpoken,
  kcalWord,
  LOG_SHORT,
  logLabel,
  logSpoken,
  macroSpoken,
  macroValue,
  mealSpoken,
  mealValue,
  messageSpoken,
  NOTHING_LOGGED,
  ofBudget,
  OPEN_BUTTON,
  PHOTO_WORD,
  photoSpoken,
  REPEAT_WORD,
  repeatSpoken,
  rootSpoken,
  SEARCH_WORD,
  searchSpoken,
  SETUP_BUTTON,
  SETUP_LINE,
  SETUP_TITLE,
  streakFigure,
  streakSpoken,
  STREAK_WORD,
  UNDO_WORD,
  undoLabel,
  undoSpoken,
  waterCaption,
  waterRootSpoken,
  waterSpoken,
  waterSubLine,
  WEEK_LETTERS,
  weekSpoken,
  widgetDate,
} from './words';

/** The look of each drawing: the library shows `light` while the phone is light and `dark` while it is dark. */
export interface WidgetThemes {
  light: ThemeName;
  dark: ThemeName;
}

/** A button that opens the app at a screen. */
export interface WidgetLink {
  label: string;
  spoken: string;
  uri: string;
}

export interface WidgetMacro {
  key: 'protein' | 'carbs' | 'fat';
  name: string;
  /** "62 / 152 g". */
  value: string;
  eaten: number;
  goal: number;
  kind: 'reach' | 'limit';
  spoken: string;
}

export interface WidgetWeekDay {
  date: ISODate;
  letter: string;
  state: 'past' | 'today' | 'future' | 'before';
  eaten: number;
  budget: number;
}

export interface WidgetMealRow {
  meal: MealType;
  name: string;
  /** "446 kcal", or "Add" for an empty meal. */
  value: string;
  empty: boolean;
  spoken: string;
  uri: string;
}

export interface WidgetDay {
  kind: 'day';
  date: ISODate;
  /** "Wed, Nov 25". */
  dateLine: string;
  /** No food logged on the day: the figure is the whole budget and the log button leads. */
  empty: boolean;
  kcal: {
    /** "941", the distance from the budget, never signed. */
    figure: string;
    word: 'left' | 'above';
    over: boolean;
    /** "1,219 eaten of 2,160", or "Nothing logged yet". */
    eatenLine: string;
    /** "of 2,160": the glance's line. */
    ofLine: string;
    eaten: number;
    budget: number;
    /** Workout calories in the budget, drawn as hatched headroom at the top of the cup. */
    headroom: number;
    spoken: string;
  };
  water: {
    /** "1.48 of 3.3 L". */
    line: string;
    /** "1.48" and "L" (the amount and its unit, drawn apart), "of 3.3 L" and the water widget's "of 3.3 L · 1.82 L left". */
    amount: string;
    unit: string;
    ofGoal: string;
    sub: string;
    caption: string;
    reached: boolean;
    ml: number;
    goalMl: number;
    spoken: string;
  };
  glass: { ml: number; label: string; spoken: string };
  /** The glass just logged from the widget, while it can be undone: its Undo takes the glass button's place. */
  added: { id: string; label: string; undoSpoken: string } | null;
  /** The meal of the hour's log button, and the taller sizes' row of four. */
  log: WidgetLink;
  search: WidgetLink;
  photo: WidgetLink;
  repeat: WidgetLink;
  /** The taller sizes only (null when not asked for). */
  macros: WidgetMacro[] | null;
  week: { days: WidgetWeekDay[]; spoken: string } | null;
  streak: { figure: string; word: string; spoken: string } | null;
  meals: WidgetMealRow[] | null;
  spoken: string;
  /** The water widget's spoken name. */
  waterSpoken: string;
  themes: WidgetThemes;
}

/** A drawing with no figures: before set-up, or when the data cannot be read or a glass not saved. It opens the app. */
export interface WidgetMessage {
  kind: 'message';
  title: string;
  line: string;
  /** The one button's word ("Set up", "Open"): the whole widget opens the app, the button says so where a finger expects it. */
  button: string;
  spoken: string;
  themes: WidgetThemes;
}

export type WidgetFigures = WidgetDay | WidgetMessage;

/** The looks for the stored settings: the person's look, which follows the phone only on "Match my phone". */
export function widgetThemes(s: Pick<Store, 'settings' | 'profile'>): WidgetThemes {
  // Until set-up is finished the app shows its lead look on a light phone, and so does the widget.
  const lead = !s.profile?.onboardedAt;
  return { light: themeNameFor(s.settings, 'light', lead), dark: themeNameFor(s.settings, 'dark', lead) };
}

/** A drawing with two lines of words and no figures. */
export function widgetMessage(s: Pick<Store, 'settings' | 'profile'>, title: string, line: string, button: string = OPEN_BUTTON): WidgetMessage {
  return { kind: 'message', title, line, button, spoken: messageSpoken(title, line), themes: widgetThemes(s) };
}

/**
 * The meal a log button names at `now`: the meal of the hour, or null ("Log food") when the meal
 * changes within the hour, since the widget is drawn about once an hour.
 */
export function mealOfHour(now: number): MealType | null {
  const meal = mealForTime(new Date(now));
  return mealForTime(new Date(now + 59 * 60_000)) === meal ? meal : null;
}

export interface WidgetModelOptions {
  /** The time of the drawing, for the meal of the hour (read by the caller in its handler). Without it the button says "Log food". */
  now?: number;
  /** The taller sizes' figures: the macros, the week, the streak and the meals. */
  extras?: boolean;
}

/** The water's amount and unit as drawn apart ("1.48" "L"), and the goal ("of 3.3 L"). */
export function waterParts(ml: number, goalMl: number, units: Profile['units']): { amount: string; unit: string; ofGoal: string } {
  const amount = formatVolume(Math.max(0, ml), units);
  const space = amount.indexOf(' ');
  return { amount: amount.slice(0, space), unit: amount.slice(space + 1), ofGoal: `of ${formatVolume(Math.max(0, goalMl), units)}` };
}

function weekOf(s: Store, date: ISODate, profile: Profile): WidgetWeekDay[] {
  const food = live(s.foodEntries);
  const activities = live(s.activities);
  const weights = live(s.weights);
  const water = live(s.water);
  const days = live(s.days);
  const setup = profile.onboardedAt ? profile.onboardedAt.slice(0, 10) : date;
  const monday = startOfWeek(date);
  return WEEK_LETTERS.map((letter, i) => {
    const d = addDays(monday, i);
    if (d > date) return { date: d, letter, state: 'future' as const, eaten: 0, budget: 0 };
    if (d < setup) return { date: d, letter, state: 'before' as const, eaten: 0, budget: 0 };
    const sum = computeDay(d, profile, computeEnergyModel(profile, food, weights, d, activities), food, activities, water, days);
    return { date: d, letter, state: d === date ? ('today' as const) : ('past' as const), eaten: Math.round(sum.eaten.kcal), budget: sum.budget };
  });
}

function macrosOf(day: DaySummary): WidgetMacro[] {
  const rows: [WidgetMacro['key'], string, number, number, WidgetMacro['kind']][] = [
    ['protein', 'Protein', day.eaten.protein, day.macros.proteinG, 'reach'],
    ['carbs', 'Carbs', day.eaten.carbs, day.macros.carbsG, 'limit'],
    ['fat', 'Fat', day.eaten.fat, day.macros.fatG, 'limit'],
  ];
  return rows.map(([key, name, eaten, goal, kind]) => ({ key, name, value: macroValue(eaten, goal), eaten: Math.round(eaten), goal: Math.round(goal), kind, spoken: macroSpoken(name, eaten, goal, kind) }));
}

function mealsOf(day: DaySummary): WidgetMealRow[] {
  return MEALS.map(({ id, label }) => {
    const entries = day.byMeal[id];
    const logged = hasFoodLogged(entries);
    const kcal = logged ? entries.reduce((n, e) => n + e.nutrients.kcal, 0) : null;
    return { meal: id, name: label, value: mealValue(kcal), empty: !logged, spoken: mealSpoken(id, kcal), uri: logged ? diaryUri(id) : mealUri(id) };
  });
}

/**
 * The widgets' figures for `date` (today, read by the caller in its handler), with the glass the
 * widget may still undo (`recentWidgetGlass`).
 */
export function widgetModel(s: Store, date: ISODate, recent: RecentGlass | null = null, opts: WidgetModelOptions = {}): WidgetFigures {
  const profile = s.profile;
  if (!profile?.onboardedAt) return widgetMessage(s, SETUP_TITLE, SETUP_LINE, SETUP_BUTTON);
  const food = live(s.foodEntries);
  const activities = live(s.activities);
  const day = computeDay(date, profile, computeEnergyModel(profile, food, live(s.weights), date, activities), food, activities, live(s.water), live(s.days));
  const units = profile.units;
  const over = day.remaining < 0;
  const eaten = Math.round(day.eaten.kcal);
  const empty = !hasFoodLogged(day.entries);
  const headroom = Math.max(0, day.exerciseAdded);
  const kcalHeard = kcalSpoken(day.remaining, eaten, day.budget, headroom, empty);
  const line = waterOfGoal(day.waterMl, day.waterGoalMl, units);
  const reached = day.waterGoalMl > 0 && day.waterMl >= day.waterGoalMl;
  const waterHeard = waterSpoken(line, reached);
  const parts = waterParts(day.waterMl, day.waterGoalMl, units);
  const ml = defaultGlass(s.settings.waterPresets);
  const added = recent && recent.date === date ? { id: recent.id, label: undoLabel(recent.ml, units), undoSpoken: undoSpoken(recent.ml, units) } : null;
  const meal = opts.now === undefined ? null : mealOfHour(opts.now);
  const repeatable = meal ? mealRepeat(food, date, meal) : null;
  const repeat: WidgetLink =
    meal && repeatable && repeatable.items.length > 0 && !repeatable.already
      ? { label: REPEAT_WORD, spoken: repeatSpoken(meal), uri: diaryUri(meal) }
      : { label: DIARY_WORD, spoken: DIARY_SPOKEN, uri: diaryUri(null) };
  const week = opts.extras ? weekOf(s, date, profile) : null;
  const streak = opts.extras ? computeConsistency(foodLoggedDates(food), date).streak : 0;
  return {
    kind: 'day',
    date,
    dateLine: widgetDate(date),
    empty,
    kcal: {
      figure: formatNumber(Math.abs(day.remaining)),
      word: kcalWord(over),
      over,
      eatenLine: empty ? NOTHING_LOGGED : eatenLine(eaten, day.budget),
      ofLine: ofBudget(day.budget),
      eaten,
      budget: day.budget,
      headroom,
      spoken: kcalHeard,
    },
    water: {
      line,
      ...parts,
      sub: waterSubLine(parts.ofGoal, formatWaterLeft(day.waterMl, day.waterGoalMl, units), reached),
      caption: waterCaption(reached),
      reached,
      ml: day.waterMl,
      goalMl: day.waterGoalMl,
      spoken: waterHeard,
    },
    glass: { ml, label: glassLabel(ml, units), spoken: glassSpoken(ml, units) },
    added,
    log: { label: logLabel(meal), spoken: logSpoken(meal), uri: mealUri(meal) },
    search: { label: SEARCH_WORD, spoken: searchSpoken(meal), uri: mealUri(meal, SEARCH_URI) },
    photo: { label: PHOTO_WORD, spoken: photoSpoken(meal), uri: mealUri(meal, PHOTO_URI) },
    repeat,
    macros: opts.extras ? macrosOf(day) : null,
    week: week ? { days: week, spoken: weekSpoken(week) } : null,
    streak: opts.extras && streak > 0 ? { figure: streakFigure(streak), word: STREAK_WORD, spoken: streakSpoken(streak) } : null,
    meals: opts.extras ? mealsOf(day) : null,
    spoken: rootSpoken(date, kcalHeard, waterHeard),
    waterSpoken: waterRootSpoken(date, waterHeard),
    themes: widgetThemes(s),
  };
}

/** The glass button's words, richest first: "+ 250 ml", or its Undo ("Undo 250 ml", then "Undo"). */
export function glassWords(f: WidgetDay): string[] {
  return f.added ? [f.added.label, UNDO_WORD] : [f.glass.label];
}

/** The words the day drawing draws, as drawn: what `dayLayout` measures. */
export function dayTexts(f: WidgetDay): DayTexts {
  const today = f.week ? f.week.days.findIndex((d) => d.state === 'today') : -1;
  return {
    header: HEADER_TODAY,
    date: f.dateLine,
    figure: f.kcal.figure,
    word: f.kcal.word,
    eaten: f.kcal.eatenLine,
    amount: f.water.amount,
    unit: f.water.unit,
    ofGoal: f.water.ofGoal,
    waterWord: f.water.caption,
    waterLine: f.water.line,
    glass: glassWords(f),
    log: [f.log.label, LOG_SHORT],
    search: f.search.label,
    photo: f.photo.label,
    repeat: f.repeat.label,
    empty: f.empty,
    macros: f.macros ? f.macros.map((m) => ({ name: m.name, value: m.value })) : null,
    week: f.week ? { letters: f.week.days.map((d) => d.letter), today } : null,
    streak: f.streak ? { figure: f.streak.figure, word: f.streak.word } : null,
    meals: f.meals ? f.meals.map((m) => ({ name: m.name, value: m.value })) : null,
  };
}

/** The calories glance's words (the day widget at 2 x 2). */
export function glanceTexts(f: WidgetDay): GlanceTexts {
  return { header: HEADER_CALORIES, figure: f.kcal.figure, units: `kcal ${f.kcal.word}`, of: f.kcal.ofLine };
}

/** The water widget's words. */
export function waterTexts(f: WidgetDay): WaterTexts {
  return { header: HEADER_WATER, amount: f.water.amount, unit: f.water.unit, sub: [f.water.sub, f.water.ofGoal], glass: glassWords(f) };
}

/**
 * Every word the home-screen widgets draw or say. Pure, tested (words.test.ts: the examples, and no
 * "!", no "over", no banned word in any string). Worded as Today words the same figures: "941 kcal
 * left", "130 kcal above" (never "over", never a verdict), "1,219 eaten of 2,160" (the budget said
 * once), "1.48 of 3.3 L" (`waterOfGoal`). A control's spoken name starts with its drawn words (label
 * in name); every other spoken label says its units in full (`spokenUnits`).
 */
import { formatShortDate, weekdayShort } from '@/lib/dates';
import { MEAL_LABEL } from '@/lib/nutrition';
import { spokenUnits } from '@/lib/spokenUnits';
import { formatNumber, formatVolume } from '@/lib/units';
import type { ISODate, MealType, UnitSystem } from '@/types';

/** The date the numbers are for, in the header beside "Today": "Wed, Nov 25". A drawing can be a refresh behind midnight, so the date says which day it counts. */
export function widgetDate(date: ISODate): string {
  return `${weekdayShort(date)}, ${formatShortDate(date)}`;
}

/** The headers: the day widget's, its glance's (2 x 2) and the water widget's. */
export const HEADER_TODAY = 'Today';
export const HEADER_CALORIES = 'Calories';
export const HEADER_WATER = 'Water';

/** The word under "kcal" beside the big number, as on Today. */
export function kcalWord(over: boolean): 'left' | 'above' {
  return over ? 'above' : 'left';
}

/** "1,219 eaten of 2,160": the budget (the target plus what workouts add), said once, as Today's cup says it. */
export function eatenLine(eaten: number, budget: number): string {
  return `${formatNumber(Math.round(eaten))} eaten of ${formatNumber(Math.round(budget))}`;
}

/** Under the figure on a day with no food logged: the figure is the whole budget. */
export const NOTHING_LOGGED = 'Nothing logged yet';

/** The glance's line under "kcal left": "of 2,160". */
export function ofBudget(budget: number): string {
  return `of ${formatNumber(Math.round(budget))}`;
}

/** The calorie half as a screen reader hears it, then where a tap goes. */
export function kcalSpoken(remaining: number, eaten: number, budget: number, added: number, empty = false): string {
  const left = formatNumber(Math.abs(Math.round(remaining)));
  const where = remaining < 0 ? `${left} kilocalories above the day's budget` : `${left} kilocalories left`;
  const sum = added > 0 ? `, about ${formatNumber(Math.round(added))} of it added by workouts` : '';
  const what = empty ? `Nothing logged yet, a ${formatNumber(Math.round(budget))} kilocalorie budget` : `${formatNumber(Math.round(eaten))} eaten of a ${formatNumber(Math.round(budget))} kilocalorie budget`;
  return `${where}. ${what}${sum}. Open Today`;
}

/** The water figures' caption: what they are, or that the goal is reached (said plainly, as Water says it). */
export function waterCaption(reached: boolean): string {
  return reached ? 'Goal reached' : 'Water';
}

/** The water widget's line under the amount: "of 3.3 L · 1.82 L left", or "of 3.3 L · goal reached". */
export function waterSubLine(ofGoal: string, left: string, reached: boolean): string {
  return `${ofGoal} · ${reached ? 'goal reached' : `${left} left`}`;
}

/** The water half as a screen reader hears it: "Water, 1.48 of 3.3 litres. Open Water". */
export function waterSpoken(line: string, reached: boolean): string {
  return `Water, ${spokenUnits(line)}${reached ? ', goal reached' : ''}. Open Water`;
}

/** The glass as drawn: "+ 250 ml", "+ 12 fl oz". */
export function glassLabel(ml: number, units: UnitSystem): string {
  return `+ ${formatVolume(ml, units)}`;
}

/** The glass as heard: "Add 250 ml of water" (its drawn words, so voice control finds it by what it shows). */
export function glassSpoken(ml: number, units: UnitSystem): string {
  return `Add ${formatVolume(ml, units)} of water`;
}

/** The water caption for a few minutes after a glass from the widget: "250 ml added". */
export function addedCaption(ml: number, units: UnitSystem): string {
  return `${formatVolume(ml, units)} added`;
}

export const UNDO_WORD = 'Undo';

/** The Undo in the glass's place: "Undo 250 ml" ("Undo" where that does not fit). */
export function undoLabel(ml: number, units: UnitSystem): string {
  return `${UNDO_WORD} ${formatVolume(ml, units)}`;
}

/** The Undo as heard: "Undo 250 ml of water". */
export function undoSpoken(ml: number, units: UnitSystem): string {
  return `Undo ${formatVolume(ml, units)} of water`;
}

/** The meal a log button names, lower case after "Log": "lunch", "snacks". */
export function mealWord(meal: MealType): string {
  return MEAL_LABEL[meal].toLowerCase();
}

/** The second button: "Log lunch", or "Log food" when a meal changes within the hour (the widget is drawn hourly). */
export function logLabel(meal: MealType | null): string {
  return meal ? `Log ${mealWord(meal)}` : 'Log food';
}

export const LOG_SHORT = 'Log';

/** The log button as heard: its words, then where it goes. */
export function logSpoken(meal: MealType | null): string {
  return meal ? `${logLabel(meal)}. Open food search for ${mealWord(meal)}` : `${logLabel(null)}. Open food search`;
}

/** The taller widget's row of four: an icon over one word each. */
export const SEARCH_WORD = 'Search';
export const PHOTO_WORD = 'Photo';
export const REPEAT_WORD = 'Repeat';
export const DIARY_WORD = 'Diary';

export function searchSpoken(meal: MealType | null): string {
  return meal ? `${SEARCH_WORD}. Open food search for ${mealWord(meal)}` : `${SEARCH_WORD}. Open food search`;
}

export function photoSpoken(meal: MealType | null): string {
  return meal ? `${PHOTO_WORD}. AI estimate from a photo, for ${mealWord(meal)}` : `${PHOTO_WORD}. AI estimate from a photo`;
}

/** Repeat opens the diary at the meal, where yesterday's meal is offered again: the widget itself never writes food. */
export function repeatSpoken(meal: MealType): string {
  return `${REPEAT_WORD}. Open the diary to repeat yesterday's ${mealWord(meal)}`;
}

export const DIARY_SPOKEN = `${DIARY_WORD}. Open today's food diary`;

/** "62 / 152 g": a macro eaten of its goal. */
export function macroValue(eaten: number, goal: number): string {
  return `${formatNumber(Math.round(eaten))} / ${formatNumber(Math.round(goal))} g`;
}

/** "Protein, 62 of 152 grams, goal reached". Protein is a goal to reach; carbs and fat are limits ("above" past them). */
export function macroSpoken(name: string, eaten: number, goal: number, kind: 'reach' | 'limit'): string {
  const e = Math.round(eaten);
  const g = Math.round(goal);
  const state = kind === 'reach' ? (g > 0 && e >= g ? ', goal reached' : '') : g > 0 && e > g ? ', above' : '';
  return `${name}, ${formatNumber(e)} of ${formatNumber(g)} grams${state}`;
}

/** The streak figure: "33 days", "1 day". */
export function streakFigure(days: number): string {
  return `${formatNumber(days)} ${days === 1 ? 'day' : 'days'}`;
}

export const STREAK_WORD = 'logging streak';

export function streakSpoken(days: number): string {
  return `${streakFigure(days)} logging streak`;
}

/** The week's day letters, Monday first. */
export const WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
const WEEK_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

export interface WeekDayWords {
  state: 'past' | 'today' | 'future' | 'before';
  eaten: number;
  budget: number;
}

/** The week's cups as one image: "This week: Monday 2,095 of 2,190 kilocalories, above; ... Saturday, still to come." */
export function weekSpoken(days: readonly WeekDayWords[]): string {
  const parts = days.map((d, i) => {
    const name = `${WEEK_NAMES[i]}${d.state === 'today' ? ', today' : ''}`;
    if (d.state === 'future') return `${name}, still to come`;
    if (d.state === 'before') return `${name}, before set-up`;
    const above = d.budget > 0 && d.eaten > d.budget ? ', above' : '';
    return `${name} ${formatNumber(Math.round(d.eaten))} of ${formatNumber(Math.round(d.budget))} kilocalories${above}`;
  });
  return `This week: ${parts.join('; ')}.`;
}

/** The meals row (the tallest size): the meal's calories, or "Add" for an empty meal. */
export const ADD_WORD = 'Add';

export function mealValue(kcal: number | null): string {
  return kcal === null ? ADD_WORD : `${formatNumber(Math.round(kcal))} kcal`;
}

export function mealSpoken(meal: MealType, kcal: number | null): string {
  return kcal === null ? `${MEAL_LABEL[meal]}, ${ADD_WORD}. Open food search for ${mealWord(meal)}` : `${MEAL_LABEL[meal]}, ${formatNumber(Math.round(kcal))} kcal. Open the diary at ${mealWord(meal)}`;
}

/** The whole day widget as a screen reader hears it on entering it. */
export function rootSpoken(date: ISODate, kcal: string, water: string): string {
  const strip = (s: string) => s.replace(/\. Open (Today|Water)$/, '');
  return `HealthCal, ${widgetDate(date)}. ${strip(kcal)}. ${strip(water)}.`;
}

/** The water widget as a screen reader hears it on entering it. */
export function waterRootSpoken(date: ISODate, water: string): string {
  return `HealthCal water, ${widgetDate(date)}. ${water.replace(/\. Open Water$/, '')}.`;
}

/** Before set-up is finished there is nothing to count: the whole widget opens the app. */
export const SETUP_TITLE = 'Set up HealthCal';
export const SETUP_LINE = 'Calories left and water show here after set-up.';
export const SETUP_BUTTON = 'Set up';

/** The device's saved data could not be read for this drawing: no number is shown, the app is one tap away. */
export const OPEN_TITLE = 'Open HealthCal';
export const OPEN_LINE = 'To see today, open the app.';
export const OPEN_BUTTON = 'Open';

/** A glass could not be saved on the phone (storage full, or a write that failed). No number is shown. */
export const NOT_SAVED_TITLE = 'Not saved';
export const NOT_SAVED_LINE = 'Open HealthCal to add the glass there.';

/** The spoken name of a message drawing: its two lines, then where a tap goes. */
export function messageSpoken(title: string, line: string): string {
  return `HealthCal. ${title}. ${line} Open HealthCal`;
}

/** Profile's row that places the widget (Android only). */
export const ROW_TITLE = 'Home screen widget';
export const ROW_LINE = 'Calories left and water, with one-tap water and food logging';
export const ROW_PLACED = 'On your home screen. Tap to add another';
/** Profile's second row: the water widget (2 x 2, down to 2 x 1). */
export const WATER_ROW_TITLE = 'Water widget';
export const WATER_ROW_LINE = 'Water today, with a one-tap glass';

/** Said where the launcher cannot place a widget for an app: how to add it from the home screen itself. */
export const ROW_HOW_TO_ADD = 'Add it from your home screen: hold an empty spot, tap Widgets, then HealthCal.';
export const ROW_HOW_TO_ADD_SHORT = 'Add it from your home screen’s Widgets list';

/** Profile's choice of the widgets' colours (Android 12 and up). */
export const COLOURS_TITLE = 'Widget colours';
export const COLOURS_LOOK = 'HealthCal look';
export const COLOURS_LOOK_LINE = 'The look you chose in the app';
export const COLOURS_PHONE = 'Match my phone';
export const COLOURS_PHONE_LINE = 'Card and buttons in your wallpaper’s colours; the cups keep theirs';

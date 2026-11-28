/**
 * The home-screen widgets' fixed names. `WIDGET_NAME` is the `name` in app.json's
 * react-native-android-widget plugin and the generated class (app.healthcal.mobile.widget.TodayWidget):
 * keep it, because a renamed widget leaves the old generated class behind (`expo prebuild` without
 * `--clean`) and removes every placed copy from people's home screens. The same holds for
 * `WATER_WIDGET_NAME` (app.healthcal.mobile.widget.WaterWidget) from its first build on.
 */
import type { MealType } from '@/types';

export const WIDGET_NAME = 'TodayWidget';
export const WATER_WIDGET_NAME = 'WaterWidget';

/** Every widget the app draws, in the order they are refreshed. */
export const WIDGET_NAMES = [WIDGET_NAME, WATER_WIDGET_NAME] as const;
export type WidgetName = (typeof WIDGET_NAMES)[number];

/** The widgets' own click actions, handled by the task (`task.ts`). */
export const ADD_GLASS = 'ADD_GLASS';
export const UNDO_GLASS = 'UNDO_GLASS';

/** Where the widgets open the app (routes that exist: see the project guide's Routes). */
export const TODAY_URI = 'healthcal://';
export const WATER_URI = 'healthcal://water';
export const SEARCH_URI = 'healthcal://food/search';
export const PHOTO_URI = 'healthcal://food/photo';
export const DIARY_URI = 'healthcal://diary';

/** `base` for a meal: "healthcal://food/search?meal=lunch"; without a meal the screen picks the meal of the moment. */
export function mealUri(meal: MealType | null, base: string = SEARCH_URI): string {
  return meal ? `${base}?meal=${meal}` : base;
}

/** The diary, at a meal when one is given. */
export function diaryUri(meal: MealType | null): string {
  return meal ? `${DIARY_URI}?meal=${meal}` : DIARY_URI;
}

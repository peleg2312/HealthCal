'use no memo';
/**
 * Draws a placed widget by its name (the library's `WidgetInfo.widgetName`): the day widget
 * (`TodayWidget`) or the water widget (`WaterWidget`), each as one drawing for a light phone and one
 * for a dark phone, in the colours the drawing carries (`WidgetDrawing.palettes`).
 */
import type { WidgetInfo, WidgetRepresentation } from 'react-native-android-widget';

import { WATER_WIDGET_NAME } from './name';
import type { WidgetDrawing } from './task';
import { todayLook } from './TodayWidget';
import { waterLook } from './WaterWidget';

export function drawWidget(d: WidgetDrawing, info: WidgetInfo): WidgetRepresentation {
  const look = info.widgetName === WATER_WIDGET_NAME ? waterLook : todayLook;
  return { light: look(d, d.palettes.light.colors, info), dark: look(d, d.palettes.dark.colors, info) };
}

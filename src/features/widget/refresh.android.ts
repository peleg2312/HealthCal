/**
 * Android: keeps the placed widgets (both kinds) drawing what the app holds. Started from the root layout once
 * the app is ready (`startWidgetRefresh`): it draws every placed copy after a change in the store
 * (1.5 s after the last one, as the reminders are rebuilt), when the app leaves the front, and at
 * the next local midnight while the app stays open, so the widget shows the new day, and when
 * Profile's "Widget colours" changes. A wallpaper's new colours show at the next drawing (the app
 * leaving the front, a change, the hourly refresh), since the widget is a picture. Without the
 * app, the launcher's schedule (app.json's `updatePeriodMillis`) and the widget's own taps draw it.
 * A sign-out or an erase is a store change too: the widget then shows "Set up HealthCal".
 */
import { AppState } from 'react-native';
import { getWidgetInfo, requestWidgetUpdate, requestWidgetUpdateById } from 'react-native-android-widget';

import { useStore } from '@/store';
import { useHydration } from '@/store/persistence';

import { loadColourChoice, onColourChoice } from './colourChoice';
import { untilMidnight } from './midnight';
import { WIDGET_NAMES } from './name';
import { currentDrawing } from './task';
import { drawWidget } from './widgets';

const DEBOUNCE_MS = 1500;

function warn(where: string, e: unknown) {
  console.warn(`[widget] ${where}:`, e instanceof Error ? e.message : e);
}

/** Draw every placed copy of both widgets from the store as it is now (nothing while the store is not loaded). */
export async function refreshWidgets(): Promise<void> {
  if (useHydration.getState().status !== 'ready') return;
  await loadColourChoice();
  for (const widgetName of WIDGET_NAMES) {
    try {
      await requestWidgetUpdate({ widgetName, renderWidget: (info) => drawWidget(currentDrawing(), info) });
    } catch (e) {
      warn(`refresh ${widgetName}`, e);
    }
  }
}

/** Draw every placed copy of both widgets but `exceptId`, which the task has just drawn. */
export async function drawOtherWidgets(exceptId: number): Promise<void> {
  for (const widgetName of WIDGET_NAMES) {
    try {
      const placed = await getWidgetInfo(widgetName);
      for (const info of placed) {
        if (info.widgetId === exceptId) continue;
        await requestWidgetUpdateById({ widgetName, widgetId: info.widgetId, renderWidget: (i) => drawWidget(currentDrawing(), i) });
      }
    } catch (e) {
      warn(`other copies of ${widgetName}`, e);
    }
  }
}

/** Start following the store; returns the stop. */
export function startWidgetRefresh(): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let midnight: ReturnType<typeof setTimeout> | null = null;
  const soon = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void refreshWidgets(), DEBOUNCE_MS);
  };
  const atMidnight = () => {
    midnight = setTimeout(() => {
      void refreshWidgets();
      atMidnight();
    }, untilMidnight(new Date()));
  };
  void refreshWidgets();
  atMidnight();
  const unsub = useStore.subscribe(soon);
  // Profile's "Widget colours": redraw at once in the colours chosen.
  const unColours = onColourChoice(() => void refreshWidgets());
  const app = AppState.addEventListener('change', (state) => {
    if (state !== 'active') void refreshWidgets();
  });
  return () => {
    unsub();
    unColours();
    app.remove();
    if (timer) clearTimeout(timer);
    if (midnight) clearTimeout(midnight);
  };
}

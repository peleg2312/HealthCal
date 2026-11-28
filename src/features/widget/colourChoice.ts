/**
 * Profile's "Widget colours" choice: the HealthCal look, or the phone's own colours ("Match my
 * phone", Android 12 and up). Kept on this device only (AsyncStorage `healthcal.widgetColours`,
 * never the store, the synced settings or the export): it is about this phone's wallpaper. The
 * widget's task reads it before it draws (`loadColourChoice`, once per process, then from memory);
 * Profile writes it with `setColourChoice` and redraws the widgets.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { WidgetColourChoice } from './colors';

export const WIDGET_COLOURS_KEY = 'healthcal.widgetColours';

/** A stored value as a choice: anything but 'phone' is the HealthCal look. */
export function parseColourChoice(v: unknown): WidgetColourChoice {
  return v === 'phone' ? 'phone' : 'look';
}

let current: WidgetColourChoice | null = null;
let loading: Promise<WidgetColourChoice> | null = null;
const listeners = new Set<(c: WidgetColourChoice) => void>();

/** The choice as last read or written in this process ('look' before the first read). */
export function colourChoiceNow(): WidgetColourChoice {
  return current ?? 'look';
}

/** Read the stored choice once per process (single flight); a read that fails is the HealthCal look. */
export function loadColourChoice(): Promise<WidgetColourChoice> {
  if (current) return Promise.resolve(current);
  loading ??= AsyncStorage.getItem(WIDGET_COLOURS_KEY)
    .then((v) => parseColourChoice(v))
    .catch(() => 'look' as const)
    .then((c) => {
      current ??= c;
      return current;
    });
  return loading;
}

/** Store a new choice and tell whoever listens (Profile's row, the widget refresh). */
export async function setColourChoice(c: WidgetColourChoice): Promise<void> {
  current = c;
  for (const l of listeners) l(c);
  try {
    await AsyncStorage.setItem(WIDGET_COLOURS_KEY, c);
  } catch (e) {
    console.warn('[widget] colours:', e instanceof Error ? e.message : e);
  }
}

export function onColourChoice(l: (c: WidgetColourChoice) => void): () => void {
  listeners.add(l);
  return () => void listeners.delete(l);
}

/** Tests only. */
export function resetColourChoiceForTests(): void {
  current = null;
  loading = null;
  listeners.clear();
}

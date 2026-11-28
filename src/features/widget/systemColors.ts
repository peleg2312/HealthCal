/**
 * The phone's dynamic colours (Material You) for the widget's "Match my phone". The iPhone and the
 * web have no home-screen widget and no such colours: null. Android's is `systemColors.android.ts`.
 */
import type { SystemPalette } from './colors';

export function readSystemColors(): SystemPalette | null {
  return null;
}

/** Whether this phone can draw the widget in its own colours (Android 12 and up). */
export const systemColorsSupported = false;

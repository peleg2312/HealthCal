/**
 * Android: the phone's dynamic colours (Material You), read by the local Expo module
 * `healthcal-system-colors` (modules/healthcal-system-colors) from `android.R.color.system_*`
 * through the app's context: the tonal palettes accent1, accent2, accent3, neutral1 and neutral2 at
 * 0, 10, 50, 100 to 900 and 1000, as '#RRGGBB' under names such as 'neutral2_50'. Null below
 * Android 12 (API 31), where there are none, in a build without the module, and when the read
 * fails: the widget then draws the Pour colours.
 */
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

import type { SystemPalette } from './colors';

interface SystemColorsModule {
  read(): Record<string, string> | null;
}

const native = requireOptionalNativeModule<SystemColorsModule>('HealthCalSystemColors');

export function readSystemColors(): SystemPalette | null {
  try {
    return native?.read() ?? null;
  } catch (e) {
    console.warn('[widget] system colours:', e instanceof Error ? e.message : e);
    return null;
  }
}

export const systemColorsSupported = !!native && typeof Platform.Version === 'number' && Platform.Version >= 31;

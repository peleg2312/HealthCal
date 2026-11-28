package app.healthcal.systemcolors

import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * The phone's dynamic colours (Material You) for HealthCal's home-screen widget. `read()` answers the
 * tonal palettes accent1, accent2, accent3, neutral1 and neutral2 at the tones 0, 10, 50, 100 ... 900
 * and 1000, as "#RRGGBB" under names such as "neutral2_50", read from android.R.color.system_*
 * through the app's context, so they follow the wallpaper the phone has now. Below Android 12
 * (API 31) there are none and it answers null. It only reads; it writes nothing and asks for nothing.
 */
class SystemColorsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("HealthCalSystemColors")

    Function("read") {
      read()
    }
  }

  private fun read(): Map<String, String>? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return null
    val context = appContext.reactContext?.applicationContext ?: return null
    val out = HashMap<String, String>()
    for ((name, id) in tones()) {
      val argb = context.getColor(id)
      out[name] = String.format("#%06X", 0xFFFFFF and argb)
    }
    return out
  }

  private fun tones(): List<Pair<String, Int>> = listOf(
    "accent1_0" to android.R.color.system_accent1_0,
    "accent1_10" to android.R.color.system_accent1_10,
    "accent1_50" to android.R.color.system_accent1_50,
    "accent1_100" to android.R.color.system_accent1_100,
    "accent1_200" to android.R.color.system_accent1_200,
    "accent1_300" to android.R.color.system_accent1_300,
    "accent1_400" to android.R.color.system_accent1_400,
    "accent1_500" to android.R.color.system_accent1_500,
    "accent1_600" to android.R.color.system_accent1_600,
    "accent1_700" to android.R.color.system_accent1_700,
    "accent1_800" to android.R.color.system_accent1_800,
    "accent1_900" to android.R.color.system_accent1_900,
    "accent1_1000" to android.R.color.system_accent1_1000,
    "accent2_0" to android.R.color.system_accent2_0,
    "accent2_10" to android.R.color.system_accent2_10,
    "accent2_50" to android.R.color.system_accent2_50,
    "accent2_100" to android.R.color.system_accent2_100,
    "accent2_200" to android.R.color.system_accent2_200,
    "accent2_300" to android.R.color.system_accent2_300,
    "accent2_400" to android.R.color.system_accent2_400,
    "accent2_500" to android.R.color.system_accent2_500,
    "accent2_600" to android.R.color.system_accent2_600,
    "accent2_700" to android.R.color.system_accent2_700,
    "accent2_800" to android.R.color.system_accent2_800,
    "accent2_900" to android.R.color.system_accent2_900,
    "accent2_1000" to android.R.color.system_accent2_1000,
    "accent3_0" to android.R.color.system_accent3_0,
    "accent3_10" to android.R.color.system_accent3_10,
    "accent3_50" to android.R.color.system_accent3_50,
    "accent3_100" to android.R.color.system_accent3_100,
    "accent3_200" to android.R.color.system_accent3_200,
    "accent3_300" to android.R.color.system_accent3_300,
    "accent3_400" to android.R.color.system_accent3_400,
    "accent3_500" to android.R.color.system_accent3_500,
    "accent3_600" to android.R.color.system_accent3_600,
    "accent3_700" to android.R.color.system_accent3_700,
    "accent3_800" to android.R.color.system_accent3_800,
    "accent3_900" to android.R.color.system_accent3_900,
    "accent3_1000" to android.R.color.system_accent3_1000,
    "neutral1_0" to android.R.color.system_neutral1_0,
    "neutral1_10" to android.R.color.system_neutral1_10,
    "neutral1_50" to android.R.color.system_neutral1_50,
    "neutral1_100" to android.R.color.system_neutral1_100,
    "neutral1_200" to android.R.color.system_neutral1_200,
    "neutral1_300" to android.R.color.system_neutral1_300,
    "neutral1_400" to android.R.color.system_neutral1_400,
    "neutral1_500" to android.R.color.system_neutral1_500,
    "neutral1_600" to android.R.color.system_neutral1_600,
    "neutral1_700" to android.R.color.system_neutral1_700,
    "neutral1_800" to android.R.color.system_neutral1_800,
    "neutral1_900" to android.R.color.system_neutral1_900,
    "neutral1_1000" to android.R.color.system_neutral1_1000,
    "neutral2_0" to android.R.color.system_neutral2_0,
    "neutral2_10" to android.R.color.system_neutral2_10,
    "neutral2_50" to android.R.color.system_neutral2_50,
    "neutral2_100" to android.R.color.system_neutral2_100,
    "neutral2_200" to android.R.color.system_neutral2_200,
    "neutral2_300" to android.R.color.system_neutral2_300,
    "neutral2_400" to android.R.color.system_neutral2_400,
    "neutral2_500" to android.R.color.system_neutral2_500,
    "neutral2_600" to android.R.color.system_neutral2_600,
    "neutral2_700" to android.R.color.system_neutral2_700,
    "neutral2_800" to android.R.color.system_neutral2_800,
    "neutral2_900" to android.R.color.system_neutral2_900,
    "neutral2_1000" to android.R.color.system_neutral2_1000,
  )
}

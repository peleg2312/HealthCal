import React, { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { mostCells, tileRows } from '@/features/layout/grownFit';
import { MeasureWidth, SizeProbe, useMeasureKey } from '@/features/today/MeasureWidth';
import { cup, fonts, LOOK_HINTS, paletteFor, radius, THEME_CHOICES, THEME_LABELS, themeNameOfChoice, useTextGrowth, useTextSize, useTheme, useVeryLargeText, vesselBase, type ThemeChoice, type ThemeColors } from '@/theme';
import { PressableScale, Text } from '@/ui';

/**
 * The name on each tile. "Match my phone" and "Raspberry night" are too long for a tile a quarter of a phone wide, so
 * they are "System" and "Raspberry" here, and under 360 px, where "Raspberry" is 5 px wider than its tile, "Night"
 * (`TILE_LABELS_NARROW`). The full name is in the hint under Appearance and in the tile's spoken name.
 */
const TILE_LABELS: Record<ThemeChoice, string> = {
  ...THEME_LABELS,
  system: 'System',
  raspberry: 'Raspberry',
};
const TILE_LABELS_NARROW: Record<ThemeChoice, string> = { ...TILE_LABELS, raspberry: 'Night' };

/** One line about each choice: under Appearance for the selected one, and in each tile's screen-reader label. */
export const THEME_HINTS: Record<ThemeChoice, string> = {
  system: 'Light or dark, following your device',
  light: 'Oat paper with a persimmon accent',
  dark: 'Warm black with a persimmon cup',
  blossom: 'Champagne, pink and raspberry',
  ...LOOK_HINTS,
};

/**
 * Four tiles a row at the designed text size: System and the three first looks, then the four newer ones. With very large text
 * (`VERY_LARGE_TEXT`) the names need more room, so a row holds three (the app's size under 150% with the phone's own
 * size on top) or two (from 150%), and no name is cut short. Through the common steps a row holds as many as the
 * names, measured as drawn, fit (`ThemeSwatches`).
 */
export function swatchesPerRow(textSize: number): number {
  return textSize >= 1.5 ? 2 : textSize >= 1.15 ? 3 : 4;
}

function rowsOf(perRow: number): ThemeChoice[][] {
  const rows: ThemeChoice[][] = [];
  for (let i = 0; i < THEME_CHOICES.length; i += perRow) rows.push(THEME_CHOICES.slice(i, i + perRow));
  return rows;
}

/**
 * A miniature of a palette in its own Pour colours: the background, a card
 * (a cup) holding a small calorie vessel with that theme's level line, and a
 * water bar with its rim tick. The vessel is drawn like the kit's: a tumbler
 * with no lip, sides and base in vesselEdge, and `vesselEmpty` above the fill.
 * A `half` (one side of the System swatch) has room for the cup only.
 */
function Mini({ c, half }: { c: ThemeColors; half?: 'left' | 'right' }) {
  const vh = 26;
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.bg,
        padding: 5,
        justifyContent: 'center',
        overflow: 'hidden',
        borderTopLeftRadius: half === 'right' ? 0 : 4,
        borderTopRightRadius: half === 'left' ? 0 : 4,
        borderBottomLeftRadius: half === 'right' ? 0 : 10,
        borderBottomRightRadius: half === 'left' ? 0 : 10,
      }}>
      <View
        style={{
          backgroundColor: c.surface,
          ...cup(9, 3),
          paddingHorizontal: 5,
          paddingVertical: 5,
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: 5,
          borderWidth: 1,
          borderColor: c.border,
        }}>
        {/* The vessel: open top, sides and base in vesselEdge, empty above the calorie fill, a rim on the fill. */}
        <View
          style={{
            width: 14,
            height: vh,
            borderWidth: 1,
            borderTopWidth: 0,
            borderColor: c.vesselEdge,
            borderBottomLeftRadius: vesselBase(vh, 14) / 2,
            borderBottomRightRadius: vesselBase(vh, 14) / 2,
            backgroundColor: c.vesselEmpty,
            overflow: 'hidden',
            justifyContent: 'flex-end',
          }}>
          <View style={{ height: vh * 0.6, backgroundColor: c.calories }}>
            <View style={{ height: 2, backgroundColor: c.rim }} />
          </View>
        </View>
        {half ? null : (
          <View style={{ flex: 1, minWidth: 0, gap: 5, paddingBottom: 2 }}>
            <View
              style={{
                height: 4,
                width: '70%',
                borderRadius: 1,
                backgroundColor: c.text,
              }}
            />
            <View
              style={{
                height: 4,
                borderRadius: 1,
                backgroundColor: c.track,
                justifyContent: 'center',
              }}>
              <View
                style={{
                  width: '55%',
                  height: 4,
                  borderRadius: 1,
                  backgroundColor: c.water,
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  left: '55%',
                  width: 2,
                  height: 8,
                  backgroundColor: c.rim,
                }}
              />
            </View>
            <View
              style={{
                height: 6,
                width: 14,
                ...cup(3, 1),
                backgroundColor: c.primary,
              }}
            />
          </View>
        )}
      </View>
    </View>
  );
}

/**
 * Appearance picker: one cup per choice that previews it, four a row (the eight choices take two
 * full rows; a shorter row keeps empty places so every tile has the same width). Through the common text steps (text
 * grown in size, under VERY_LARGE_TEXT) a row holds as many as the widest name, measured as drawn in bold (the chosen
 * one's weight), fits (`mostCells`), four at most, in rows as even as they can be (`tileRows`: 3, 3, 2, never a look
 * alone on the last row); with very large text, `swatchesPerRow`. The chosen one has a
 * 2 px ink edge and its name in bold ink. The name stays inside its tile's width (a check beside
 * "Blossom" ran past the tile). The value is a `ThemeChoice`: the caller reads it with
 * `themeChoiceOf(settings)` and writes a pick with `setSettings(themeChoicePatch(choice))`.
 */
export function ThemeSwatches({ value, onChange }: { value: ThemeChoice; onChange: (v: ThemeChoice) => void }) {
  const { colors, spacing } = useTheme();
  const narrow = useWindowDimensions().width < 360;
  const size = useTextSize();
  const veryLarge = useVeryLargeText();
  const fit = useTextGrowth() > 1 && !veryLarge;
  const measureKey = useMeasureKey();
  const [rowW, setRowW] = useState(0);
  const [nameW, setNameW] = useState(0);
  const perRow = fit ? (mostCells(nameW, rowW, 4, spacing.sm) ?? 4) : swatchesPerRow(size);
  const rows = fit ? tileRows(THEME_CHOICES.length, perRow).map((row) => row.map((i) => THEME_CHOICES[i])) : rowsOf(perRow);
  const nameStyle = { fontFamily: fonts.bold, ...(narrow ? { fontSize: 13 } : null) };
  const labels = narrow ? TILE_LABELS_NARROW : TILE_LABELS;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Appearance" style={{ gap: spacing.md }}>
      {/* Unseen, and only while measuring: the row's width and the widest name as drawn in bold. */}
      {fit ? <SizeProbe key={`${measureKey}-row`} onSize={(w) => setRowW(Math.floor(w))} /> : null}
      {fit ? (
        <MeasureWidth key={`${measureKey}-names`} onWidth={setNameW}>
          <View style={{ alignItems: 'flex-start' }}>
            {THEME_CHOICES.map((choice) => (
              <Text key={choice} variant="label" style={nameStyle}>
                {labels[choice]}
              </Text>
            ))}
          </View>
        </MeasureWidth>
      ) : null}
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: spacing.sm }}>
          {row.map((choice) => {
            const selected = value === choice;
            return (
              <PressableScale
                key={choice}
                testID={`profile-theme-${choice}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, selected }}
                aria-checked={selected}
                accessibilityLabel={`${labels[choice]}. ${THEME_HINTS[choice]}`}
                feedback="select"
                onPress={() => onChange(choice)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  alignItems: 'center',
                  gap: spacing.xs,
                }}>
                <View
                  style={{
                    width: '100%',
                    height: 70,
                    ...cup(radius.tile, 5),
                    borderWidth: selected ? 2 : 1,
                    borderColor: selected ? colors.text : colors.border,
                    padding: selected ? 2 : 3,
                  }}>
                  <View style={{ flex: 1, flexDirection: 'row' }}>
                    {choice === 'system' ? (
                      <>
                        <Mini c={paletteFor(themeNameOfChoice('system', 'light'))} half="left" />
                        <Mini c={paletteFor(themeNameOfChoice('system', 'dark'))} half="right" />
                      </>
                    ) : (
                      <Mini c={paletteFor(themeNameOfChoice(choice, null))} />
                    )}
                  </View>
                </View>
                <Text
                  variant="label"
                  color={selected ? 'text' : 'textSecondary'}
                  numberOfLines={1}
                  style={{
                    maxWidth: '100%',
                    fontFamily: selected ? fonts.bold : fonts.semibold,
                    ...(narrow ? { fontSize: 13 } : null),
                  }}>
                  {labels[choice]}
                </Text>
              </PressableScale>
            );
          })}
          {Array.from({ length: perRow - row.length }, (_, i) => (
            <View key={`gap-${i}`} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
}

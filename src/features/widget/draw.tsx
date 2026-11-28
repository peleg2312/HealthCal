'use no memo';
/**
 * The pieces both widget drawings are built from (`TodayWidget.tsx`, `WaterWidget.tsx`). The library
 * draws these elements into a picture and lays real tap areas over it, so they are called as plain
 * functions (never rendered by React: no hooks, and no React Compiler, hence 'use no memo').
 *
 * Every text is drawn at the dp size the layout measured it at (font scaling off: the layout already
 * applied the phone's font scale with Android's own curve), in a box of the layout's room, on one
 * line. Autosizing is on as a safety net only: should a line ever be wider than measured, it is drawn
 * a little smaller in its box rather than cut or broken over two lines.
 *
 * The widget's own frame is the card colour edge to edge with square corners: on Android 12 and up
 * the launcher clips every widget to the system's corner radius, so the widget draws no corners and
 * no outline of its own (they would be cut at the corners). Below Android 12 nothing clips it, and
 * the frame takes the Pour card's cup corners. The cups, bars and buttons inside are Pour's.
 */
import { Platform } from 'react-native';
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

import { cup, radius } from '@/theme/tokens';

import type { WidgetColors } from './colors';
import { cupBox, cupSvg, type CupSpec } from './cup';
import { FONT_FACES } from './fonts';
import { glyphSvg, type GlyphName } from './glyphs';
import { ROOM, type ButtonLayout, type HeaderLayout, type LineBox } from './layout';

export type Hex = `#${string}`;
export const hex = (c: string) => c as Hex;

/** The margins a part is placed with. */
export type Margins = { marginLeft?: number; marginRight?: number; marginTop?: number; marginBottom?: number };

/** Whether the launcher clips the widget to the system's corners (Android 12, API 31, and up). */
export function systemCorners(): boolean {
  return Platform.OS === 'android' && typeof Platform.Version === 'number' ? Platform.Version >= 31 : true;
}

/** The widget's frame: the card colour edge to edge, the launcher's corners (or Pour's below Android 12). */
export function frame(c: WidgetColors, pad: number) {
  return {
    width: 'match_parent' as const,
    height: 'match_parent' as const,
    backgroundColor: hex(c.card),
    ...(systemCorners() ? {} : cup(radius.card)),
    padding: pad,
  };
}

/** One line of text in its box: `width` the box's width (its room, unless given). */
export function line(b: LineBox, color: string, extra: Margins = {}, key?: string, width?: number | 'match_parent') {
  return (
    <TextWidget
      key={key}
      text={b.text}
      maxLines={1}
      allowFontScaling={false}
      style={{
        ...FONT_FACES[b.font],
        fontSize: b.size,
        ...(b.tracking ? { letterSpacing: b.tracking * b.size } : {}),
        color: hex(color),
        width: width ?? b.room,
        height: b.height,
        adjustsFontSizeToFit: true,
        ...extra,
      }}
    />
  );
}

/** A Pour cup, `width` x `height` (its picture is `cupBox` of it). */
export function cupPicture(width: number, height: number, density: number, spec: Omit<CupSpec, 'width' | 'height' | 'density'>, extra: Margins = {}, key?: string) {
  const b = cupBox(width, height);
  return <SvgWidget key={key} svg={cupSvg({ ...spec, width, height, density })} style={{ width: b.width, height: b.height, ...extra }} />;
}

/** The cup's colours for a fill. */
export function cupColors(c: WidgetColors, fill: string) {
  return { fill, empty: c.vesselEmpty, edge: c.vesselEdge, rim: c.rim, headroom: c.headroom, warning: c.warning };
}

export function glyphPicture(name: GlyphName, size: number, color: string, density: number, extra: Margins = {}) {
  return <SvgWidget svg={glyphSvg(name, size, color, density)} style={{ width: size, height: size, ...extra }} />;
}

/** The header: the small cup (the app's mark, its calorie fill at 60%), the title and, at the right, the date. */
export function headerRow(H: HeaderLayout, c: WidgetColors, density: number, marginBottom: number) {
  return (
    <FlexWidget style={{ width: 'match_parent', height: H.h, flexDirection: 'row', alignItems: 'center', marginBottom }}>
      {cupPicture(H.mark.width, H.mark.height, density, { value: 0.6, max: 1, kind: 'limit', colors: cupColors(c, c.calories), rimWidth: 2 })}
      {line(H.title, c.text, { marginLeft: ROOM.markGap })}
      {H.date ? <FlexWidget style={{ flex: 1, width: 0, height: H.h }} /> : null}
      {H.date ? line(H.date, c.textSecondary) : null}
    </FlexWidget>
  );
}

export interface ButtonSpec {
  b: ButtonLayout;
  glyph: GlyphName;
  /** The glass is water on the card with the water's level line along its top; the others are tonal. */
  tone: 'glass' | 'action';
  /** Where a tap goes; none for a button inside a widget that is one tap area as a whole. */
  click?: { clickAction: string; clickActionData?: Record<string, unknown> };
  spoken?: string;
  /** Takes its share of the row (`flex`), or its own width. */
  flex?: boolean;
  /** The row of four: the glyph over the word. */
  tile?: boolean;
  extra?: Margins;
  key?: string;
}

/** The water's level line along a glass button's top. */
const GLASS_LINE = 3;

/** A 48 dp button (or a 56 dp tile): Pour's small button cup, its glyph and its words. */
export function button(s: ButtonSpec, c: WidgetColors, density: number) {
  const { b } = s;
  const ink = s.tone === 'glass' ? c.glassInk : c.actionInk;
  const fill = s.tone === 'glass' ? c.glassFill : c.actionFill;
  const corners = cup(radius.buttonSm, 5);
  const bodyH = s.tone === 'glass' ? b.h - GLASS_LINE : b.h;
  const glyphSize = s.tile ? ROOM.tileGlyph : ROOM.glyph;
  const inside = s.tile ? (
    <FlexWidget style={{ flexDirection: 'column', alignItems: 'center' }}>
      {glyphPicture(s.glyph, glyphSize, ink, density)}
      {line(b.label, ink, { marginTop: ROOM.tileGlyphGap })}
    </FlexWidget>
  ) : (
    <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
      {b.glyph ? glyphPicture(s.glyph, glyphSize, ink, density, { marginRight: ROOM.glyphGap }) : null}
      {line(b.label, ink)}
    </FlexWidget>
  );
  const size = s.flex ? { flex: 1, width: 0 } : { width: b.w };
  return (
    <FlexWidget
      key={s.key}
      {...(s.click ? { clickAction: s.click.clickAction, clickActionData: s.click.clickActionData, accessibilityLabel: s.spoken } : {})}
      style={{ ...size, height: b.h, flexDirection: 'column', ...(s.extra ?? {}) }}>
      {s.tone === 'glass' ? (
        <FlexWidget style={{ width: 'match_parent', height: GLASS_LINE, backgroundColor: hex(c.water), borderTopLeftRadius: corners.borderTopLeftRadius, borderTopRightRadius: corners.borderTopRightRadius }} />
      ) : null}
      <FlexWidget
        style={{
          width: 'match_parent',
          height: bodyH,
          backgroundColor: hex(fill),
          ...(s.tone === 'glass' ? { borderBottomLeftRadius: corners.borderBottomLeftRadius, borderBottomRightRadius: corners.borderBottomRightRadius } : corners),
          paddingHorizontal: b.padH,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {inside}
      </FlexWidget>
    </FlexWidget>
  );
}

export { baselineRowH } from './layout';

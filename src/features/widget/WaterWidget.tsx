'use no memo';
/**
 * The water widget's drawing (`WaterWidget`, 2 x 2 and 2 x 1), called as plain functions (see
 * `draw.tsx`), from the same figures as the day widget (`widgetModel`) and the same glass: the
 * header "Water", the water cup with "1.48 L" and "of 3.3 L · 1.82 L left", and the glass across the
 * foot ("+ 250 ml", its Undo in its place for a few minutes after a glass from a widget). One row
 * tall, the cup, the figures and the glass stand side by side, and the figures, then the cup, give
 * way before the glass. Two tap areas side by side: the figures open Water, the glass logs a glass.
 */
import { FlexWidget, type WidgetInfo } from 'react-native-android-widget';

import type { WidgetColors } from './colors';
import { baselineRowH, button, cupColors, cupPicture, frame, headerRow, line } from './draw';
import { ROOM, waterLayout, type WaterLayout } from './layout';
import { waterTexts, type WidgetDay } from './model';
import { WATER_URI } from './name';
import type { WidgetDrawing } from './task';
import { glassClick, messageDrawing } from './TodayWidget';

function figures(L: WaterLayout, f: WidgetDay, c: WidgetColors, density: number, tall: boolean) {
  if (!L.figures && !L.cup) return null;
  const rowH = tall ? L.figuresH : Math.max(L.figuresH, L.button.h);
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: WATER_URI }}
      accessibilityLabel={f.water.spoken}
      style={{ ...(tall ? { width: 'match_parent' as const } : {}), height: rowH, flexDirection: 'row', alignItems: tall ? 'flex-end' : 'center', ...(tall ? {} : { marginRight: ROOM.buttonGap }) }}>
      {L.cup ? cupPicture(L.cup.width, L.cup.height, density, { value: f.water.ml, max: f.water.goalMl, kind: 'reach', colors: cupColors(c, c.water) }) : null}
      {L.figures ? (
        <FlexWidget style={{ flexDirection: 'column', marginLeft: L.cup ? (tall ? ROOM.cupGap : ROOM.buttonGap) : 0 }}>
          <FlexWidget style={{ height: baselineRowH(L.amount, L.unit), flexDirection: 'row', alignItems: 'flex-end' }}>
            {line(L.amount, c.text)}
            {line(L.unit, c.text, { marginLeft: ROOM.amountUnitGap })}
          </FlexWidget>
          {L.sub ? line(L.sub, c.textSecondary) : null}
        </FlexWidget>
      ) : null}
    </FlexWidget>
  );
}

function waterDrawing(f: WidgetDay, d: WidgetDrawing, c: WidgetColors, L: WaterLayout, density: number) {
  const g = glassClick(f, d);
  const glass = (extra: object, flex: boolean) => button({ b: L.button, glyph: g.glyph, tone: 'glass', click: g.click, spoken: g.spoken, flex, extra }, c, density);
  if (L.style === 'row') {
    return (
      <FlexWidget style={{ ...frame(c, L.pad), flexDirection: 'row', alignItems: 'center' }} accessibilityLabel={f.waterSpoken}>
        {figures(L, f, c, density, false)}
        {glass({}, true)}
      </FlexWidget>
    );
  }
  return (
    <FlexWidget style={{ ...frame(c, L.pad), flexDirection: 'column', justifyContent: 'space-between' }} accessibilityLabel={f.waterSpoken}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'column' }}>
        {L.header ? headerRow(L.header, c, density, L.headerGap) : null}
        {figures(L, f, c, density, true)}
      </FlexWidget>
      {glass({ width: 'match_parent' }, false)}
    </FlexWidget>
  );
}

/** The water widget for one look, at the size the launcher gives it. */
export function waterLook(d: WidgetDrawing, c: WidgetColors, info: WidgetInfo) {
  const density = info.screenInfo?.density ?? 1;
  const f = d.figures;
  if (f.kind === 'message') return messageDrawing(f, c, info, density);
  const L = waterLayout(info.width, info.height, info.screenInfo?.fontScale ?? 1, waterTexts(f));
  return waterDrawing(f, d, c, L, density);
}

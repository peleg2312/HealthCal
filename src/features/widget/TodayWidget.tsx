'use no memo';
/**
 * The day widget's drawing (`TodayWidget`), called as plain functions (see `draw.tsx`). Everything
 * is placed from `widgetModel`'s figures and `todayLayout`'s plan, in the drawing's colours
 * (`WidgetPalettes`: the person's look, or the phone's own on "Match my phone"), one drawing for a
 * light phone and one for a dark phone, alike in structure as the library requires.
 *
 * The day (4 x 2 and up): a header (the cup mark, "Today", the date); the hero row (the calorie cup
 * with "941 kcal left" and "1,219 eaten of 2,160", a hairline, the water cup with "1.48 L" over "of
 * 3.3 L"); taller, the macro bars, the week's cups with the streak and the meals; and at the foot the
 * buttons: the glass ("+ 250 ml", its Undo in its place for a few minutes after) and "Log lunch", or
 * the row of four (the glass, Search, Photo, Repeat). Tap areas sit side by side, never nested: the
 * calorie half and the extras open Today, the water figures open Water, the glass logs one glass, the
 * other buttons open food search, the photo estimate or the diary at the meal of the hour. On a day
 * with nothing logged the log button leads.
 *
 * The calories glance (2 x 2): the header "Calories", a tall cup and "941 kcal left", "of 2,160"; the
 * whole widget opens Today. A drawing with no figures (before set-up, data that cannot be read, a
 * glass not saved) says so with one button and opens the app.
 */
import { FlexWidget, SvgWidget, type WidgetInfo } from 'react-native-android-widget';

import type { WidgetColors } from './colors';
import { barSvg, BAR_ROOM, cupBox } from './cup';
import { baselineRowH, button, cupColors, cupPicture, frame, headerRow, hex, line } from './draw';
import { messageLayout, ROOM, todayLayout, type ButtonLayout, type DayLayout, type GlanceLayout } from './layout';
import { dayTexts, glanceTexts, type WidgetDay, type WidgetMessage } from './model';
import { ADD_GLASS, TODAY_URI, UNDO_GLASS, WATER_URI } from './name';
import type { WidgetDrawing } from './task';

/** The glass button's click: one glass, or the Undo of the glass just logged. */
export function glassClick(f: WidgetDay, d: WidgetDrawing): { click: { clickAction: string; clickActionData: Record<string, unknown> }; spoken: string; glyph: 'glass' | 'undo' } {
  return f.added
    ? { click: { clickAction: UNDO_GLASS, clickActionData: { id: f.added.id } }, spoken: f.added.undoSpoken, glyph: 'undo' }
    : { click: { clickAction: ADD_GLASS, clickActionData: { ml: f.glass.ml, drawing: d.token } }, spoken: f.glass.spoken, glyph: 'glass' };
}

function actionButton(b: ButtonLayout, f: WidgetDay, d: WidgetDrawing, c: WidgetColors, density: number, opts: { flex?: boolean; tile?: boolean; extra?: object }) {
  if (b.key === 'glass') {
    const g = glassClick(f, d);
    return button({ b, glyph: g.glyph, tone: 'glass', click: g.click, spoken: g.spoken, key: b.key, ...opts }, c, density);
  }
  const link = b.key === 'log' ? f.log : b.key === 'search' ? f.search : b.key === 'photo' ? f.photo : f.repeat;
  const glyph = b.key === 'photo' ? 'photo' : b.key === 'repeat' ? (f.repeat.label === 'Diary' ? 'diary' : 'repeat') : 'search';
  return button({ b, glyph, tone: 'action', click: { clickAction: 'OPEN_URI', clickActionData: { uri: link.uri } }, spoken: link.spoken, key: b.key, ...opts }, c, density);
}

function actionsRow(L: DayLayout, f: WidgetDay, d: WidgetDrawing, c: WidgetColors, density: number) {
  const A = L.actions;
  if (A.style === 'stacked') {
    return (
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'column' }}>
        {A.buttons.map((b, i) => actionButton({ ...b, w: 0 }, f, d, c, density, { extra: { width: 'match_parent', ...(i ? { marginTop: ROOM.buttonGap } : {}) } }))}
      </FlexWidget>
    );
  }
  return (
    <FlexWidget style={{ ...(A.style === 'beside' ? {} : { width: 'match_parent' as const }), height: A.h, flexDirection: 'row' }}>
      {A.buttons.map((b, i) => actionButton(b, f, d, c, density, { flex: A.style !== 'beside', tile: A.style === 'four', extra: i ? { marginLeft: ROOM.buttonGap } : {} }))}
    </FlexWidget>
  );
}

function hero(L: DayLayout, f: WidgetDay, d: WidgetDrawing, c: WidgetColors, density: number) {
  const H = L.hero;
  const figureInk = f.kcal.over ? c.warningInk : c.caloriesInk;
  const figureRow = (
    // Bottom-aligned: Android lines the figure and "kcal left" up on their baselines.
    <FlexWidget style={{ width: 'match_parent', height: H.figureH, flexDirection: 'row', alignItems: 'flex-end' }}>
      {line(H.figure, figureInk)}
      {H.units === 'inline' ? (
        line(H.unitsLine, c.textSecondary, { marginLeft: ROOM.unitGap })
      ) : (
        <FlexWidget style={{ flexDirection: 'column', marginLeft: ROOM.unitGap, marginBottom: H.unitsDrop }}>
          {line(H.kcal, c.textSecondary)}
          {line(H.word, c.textSecondary)}
        </FlexWidget>
      )}
    </FlexWidget>
  );
  const calorieHalf = (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: TODAY_URI }}
      accessibilityLabel={f.kcal.spoken}
      style={{ flex: 1, width: 0, height: H.h, flexDirection: 'row', alignItems: 'flex-end' }}>
      {H.calCup ? cupPicture(H.calCup.width, H.calCup.height, density, { value: f.kcal.eaten, max: f.kcal.budget, headroom: f.kcal.headroom, kind: 'limit', colors: cupColors(c, c.calories) }) : null}
      <FlexWidget style={{ flex: 1, width: 0, height: H.h, flexDirection: 'column', justifyContent: 'flex-end', marginLeft: H.calCup ? ROOM.cupGap : 0 }}>
        {figureRow}
        {H.eaten ? line(H.eaten, c.textSecondary, { marginTop: ROOM.eatenGap }) : null}
      </FlexWidget>
    </FlexWidget>
  );
  const waterBeside =
    H.water === 'beside' ? (
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: WATER_URI }}
        accessibilityLabel={f.water.spoken}
        style={{ height: H.h, flexDirection: 'row', alignItems: 'flex-end', marginLeft: H.divider ? 0 : L.gap }}>
        {H.waterCup ? cupPicture(H.waterCup.width, H.waterCup.height, density, { value: f.water.ml, max: f.water.goalMl, kind: 'reach', colors: cupColors(c, c.water) }) : null}
        <FlexWidget style={{ flexDirection: 'column', marginLeft: H.waterCup ? ROOM.cupGap : 0 }}>
          <FlexWidget style={{ height: baselineRowH(H.amount, H.unit), flexDirection: 'row', alignItems: 'flex-end' }}>
            {line(H.amount, c.text)}
            {line(H.unit, c.text, { marginLeft: ROOM.amountUnitGap })}
          </FlexWidget>
          {line(H.ofGoal, c.textSecondary)}
        </FlexWidget>
      </FlexWidget>
    ) : null;
  return (
    <FlexWidget style={{ width: 'match_parent', height: L.actions.style === 'beside' ? Math.max(H.h, L.actions.h) : H.h, flexDirection: 'row', alignItems: 'center' }}>
      {calorieHalf}
      {H.water === 'beside' && H.divider ? <FlexWidget style={{ width: 1, height: H.h, marginLeft: L.gap, marginRight: L.gap, backgroundColor: hex(c.hairline) }} /> : null}
      {waterBeside}
      {L.actions.style === 'beside' ? <FlexWidget style={{ marginLeft: L.gap, flexDirection: 'row' }}>{actionsRow(L, f, d, c, density)}</FlexWidget> : null}
    </FlexWidget>
  );
}

function underRow(L: DayLayout, f: WidgetDay, c: WidgetColors, density: number) {
  const U = L.under;
  if (!U) return null;
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: WATER_URI }}
      accessibilityLabel={f.water.spoken}
      style={{ width: 'match_parent', height: U.h, marginTop: L.gap, flexDirection: 'row', alignItems: 'center' }}>
      {U.cup ? cupPicture(U.cup.width, U.cup.height, density, { value: f.water.ml, max: f.water.goalMl, kind: 'reach', colors: cupColors(c, c.water), rimWidth: 2 }, { marginRight: ROOM.underWordGap }) : null}
      {U.word ? line(U.word, c.textSecondary, { marginRight: ROOM.underWordGap }) : null}
      {line(U.line, c.text)}
    </FlexWidget>
  );
}

function extras(L: DayLayout, f: WidgetDay, c: WidgetColors, density: number) {
  if (!L.macros && !L.week) return null;
  const M = L.macros;
  const W = L.week;
  const fills = { protein: c.protein, carbs: c.carbs, fat: c.fat } as const;
  const macroRow =
    M && f.macros ? (
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row' }}>
        {f.macros.map((m, i) => {
          const col = M.cols[i];
          return (
            <FlexWidget key={m.key} style={{ width: M.colW, flexDirection: 'column', ...(i ? { marginLeft: ROOM.macroColGap } : {}) }}>
              {M.stacked ? (
                <FlexWidget style={{ flexDirection: 'column' }}>
                  {line(col.name, c.textSecondary)}
                  {line(col.value, c.text)}
                </FlexWidget>
              ) : (
                <FlexWidget style={{ width: M.colW, height: M.lineH, flexDirection: 'row', alignItems: 'flex-end' }}>
                  {line(col.name, c.textSecondary)}
                  <FlexWidget style={{ flex: 1, width: 0, height: 1 }} />
                  {line(col.value, c.text)}
                </FlexWidget>
              )}
              <SvgWidget
                svg={barSvg({ width: M.colW, height: ROOM.barH, value: m.eaten, max: m.goal, kind: m.kind, colors: { fill: fills[m.key], track: c.track, rim: c.rim, warning: c.warning }, density })}
                style={{ width: M.colW, height: ROOM.barH + 2 * BAR_ROOM, marginTop: ROOM.barGap }}
              />
            </FlexWidget>
          );
        })}
      </FlexWidget>
    ) : null;
  const cup = W ? cupBox(W.cup.width, W.cup.height) : null;
  const weekRow =
    W && cup && f.week ? (
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', ...(M ? { marginTop: L.gap } : {}) }}>
        <FlexWidget style={{ width: W.cupsW, flexDirection: 'row', justifyContent: 'space-between' }}>
          {f.week.days.map((day, i) => (
            <FlexWidget key={day.date} style={{ width: W.slotW, flexDirection: 'column', alignItems: 'center' }}>
              {day.state === 'future'
                ? cupPicture(W.cup.width, W.cup.height, density, { value: 0, max: 1, kind: 'limit', dashed: true, colors: { ...cupColors(c, c.calories), edge: c.dashEdge }, rimWidth: 2.5 })
                : cupPicture(W.cup.width, W.cup.height, density, { value: day.eaten, max: day.budget, kind: 'limit', colors: cupColors(c, c.calories), rimWidth: 2.5 })}
              <FlexWidget style={{ flexDirection: 'row', marginTop: ROOM.weekLetterGap }}>{line({ ...W.letters[i], room: W.letters[i].width }, day.state === 'today' ? c.text : c.textSecondary)}</FlexWidget>
            </FlexWidget>
          ))}
        </FlexWidget>
        {W.streak ? <FlexWidget style={{ flex: 1, width: 0, height: 1 }} /> : null}
        {W.streak ? (
          <FlexWidget style={{ flexDirection: 'column', alignItems: 'flex-end' }}>
            {line({ ...W.streak.figure, room: W.streak.figure.width }, c.text)}
            {line({ ...W.streak.word, room: W.streak.word.width }, c.textSecondary)}
          </FlexWidget>
        ) : null}
      </FlexWidget>
    ) : null;
  const spoken = [...(f.macros ?? []).map((m) => m.spoken), f.week?.spoken, f.streak?.spoken].filter(Boolean).join('. ');
  return (
    <FlexWidget clickAction="OPEN_URI" clickActionData={{ uri: TODAY_URI }} accessibilityLabel={`${spoken}. Open Today`} style={{ width: 'match_parent', flexDirection: 'column', marginTop: L.gap }}>
      {macroRow}
      {weekRow}
    </FlexWidget>
  );
}

function mealsRow(L: DayLayout, f: WidgetDay, c: WidgetColors) {
  const M = L.meals;
  if (!M || !f.meals) return null;
  return (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', marginTop: L.gap }}>
      {f.meals.map((m, i) => (
        <FlexWidget
          key={m.meal}
          clickAction="OPEN_URI"
          clickActionData={{ uri: m.uri }}
          accessibilityLabel={m.spoken}
          style={{ width: M.colW, height: M.h, flexDirection: 'column', ...(i ? { marginLeft: ROOM.mealColGap } : {}) }}>
          {line(M.cols[i].name, c.textSecondary)}
          {line(M.cols[i].value, m.empty ? c.actionInk : c.text)}
        </FlexWidget>
      ))}
    </FlexWidget>
  );
}

function dayDrawing(f: WidgetDay, d: WidgetDrawing, c: WidgetColors, L: DayLayout, density: number) {
  const content = (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'column' }}>
      {L.header ? headerRow({ ...L.header, title: L.header.title }, c, density, L.headerGap) : null}
      {hero(L, f, d, c, density)}
      {underRow(L, f, c, density)}
      {extras(L, f, c, density)}
      {mealsRow(L, f, c)}
    </FlexWidget>
  );
  return (
    // Height to spare goes between the figures and the buttons, so the figures stay at the top and the buttons at the foot.
    <FlexWidget style={{ ...frame(c, L.pad), flexDirection: 'column', justifyContent: L.actions.style === 'beside' ? 'center' : 'space-between' }} accessibilityLabel={f.spoken}>
      {content}
      {L.actions.style === 'beside' ? null : actionsRow(L, f, d, c, density)}
    </FlexWidget>
  );
}

function glanceDrawing(f: WidgetDay, c: WidgetColors, G: GlanceLayout, density: number) {
  const figureInk = f.kcal.over ? c.warningInk : c.caloriesInk;
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: TODAY_URI }}
      accessibilityLabel={f.kcal.spoken}
      style={{ ...frame(c, G.pad), flexDirection: 'column' }}>
      {G.header ? headerRow(G.header, c, density, G.headerGap) : null}
      <FlexWidget style={{ width: 'match_parent', height: G.bodyH, flexDirection: 'row', alignItems: 'flex-end' }}>
        {G.cup ? cupPicture(G.cup.width, G.cup.height, density, { value: f.kcal.eaten, max: f.kcal.budget, headroom: f.kcal.headroom, kind: 'limit', colors: cupColors(c, c.calories) }) : null}
        <FlexWidget style={{ flex: 1, width: 0, flexDirection: 'column', marginLeft: G.cup ? ROOM.cupGap : 0 }}>
          {line(G.figure, figureInk)}
          {line(G.units, c.textSecondary)}
          {G.of ? line(G.of, c.textSecondary) : null}
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  );
}

/** A drawing with no figures, for either widget: the message, and one button where there is room. The whole widget opens the app. */
export function messageDrawing(f: WidgetMessage, c: WidgetColors, info: WidgetInfo, density: number) {
  const M = messageLayout(info.width, info.height, info.screenInfo?.fontScale ?? 1, f.title, f.line, f.button);
  return (
    <FlexWidget clickAction="OPEN_APP" accessibilityLabel={f.spoken} style={{ ...frame(c, M.pad), flexDirection: 'column', justifyContent: 'space-between' }}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
        {M.cup ? cupPicture(M.cup.width, M.cup.height, density, { value: 0, max: 1, kind: 'limit', colors: cupColors(c, c.calories) }) : null}
        <FlexWidget style={{ flex: 1, width: 0, flexDirection: 'column', marginLeft: M.cup ? 12 : 0 }}>
          {M.title.map((b, i) => line(b, c.text, {}, `title-${i}`))}
          {M.line.map((b, i) => line(b, c.textSecondary, i === 0 ? { marginTop: 2 } : {}, `line-${i}`))}
        </FlexWidget>
      </FlexWidget>
      {M.button ? button({ b: { ...M.button, glyph: false }, glyph: 'add', tone: 'action', extra: { width: 'match_parent' } as object }, c, density) : null}
    </FlexWidget>
  );
}

/** The day widget for one look, at the size the launcher gives it. */
export function todayLook(d: WidgetDrawing, c: WidgetColors, info: WidgetInfo) {
  const density = info.screenInfo?.density ?? 1;
  const f = d.figures;
  if (f.kind === 'message') return messageDrawing(f, c, info, density);
  const L = todayLayout(info.width, info.height, info.screenInfo?.fontScale ?? 1, dayTexts(f), glanceTexts(f));
  return L.kind === 'day' ? dayDrawing(f, d, c, L, density) : glanceDrawing(f, c, L, density);
}

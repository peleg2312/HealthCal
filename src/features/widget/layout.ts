/**
 * How the home-screen widgets are laid out in the size the launcher gives them (dp) at the phone's
 * font scale. Pure, tested (layout.test.ts at every size from 2 x 1 to 4 x 4 and every font size).
 * A widget is a picture of Android TextViews, so a line that does not fit is cut, not wrapped
 * tidily: every line here is measured (`fonts.ts`: the bundled fonts' own widths and line boxes) at
 * the size it is really drawn (`fontScale.ts`: Android's own curve; the drawings pass these dp sizes
 * with font scaling off), and every line gets a box it fits in (`LineBox.room`). Nothing is ever cut:
 * what does not fit is left out whole, or the plan changes.
 *
 * The day widget (`TodayWidget`):
 *
 * - From `DAY_MIN_WIDTH` wide, the day (`dayLayout`): a header (the cup mark, "Today", the date), the
 *   hero row (the calorie cup with the big figure, "kcal left" and "1,219 eaten of 2,160"; a hairline;
 *   the water cup with "1.48 L" over "of 3.3 L") and two 48 dp buttons (the glass, "Log lunch").
 *   Taller, it adds what fits, richest first (`PLANS`): the three macro bars, the week's seven cups
 *   with the streak, the meals' calories, and the row of four (glass, Search, Photo, Repeat) in place
 *   of the two buttons. Wide and short (a phone held sideways), the two buttons stand beside the hero.
 * - Narrower, the calories glance (`glanceLayout`): a tall cup with "941 kcal left" and "of 2,160".
 *
 * The water widget (`WaterWidget`, `waterLayout`): a header, the water cup with "1.48 L" and "of
 * 3.3 L · 1.82 L left", and the glass across the foot; one row tall (2 x 1), the cup, the figure and
 * the glass side by side, giving up the figure, then the cup, before the glass.
 *
 * Every layout searches the same way (outermost first): the phone's own font scale and then each
 * smaller step of Android's ladder down to the designed size (`scaleSteps`), what is shown (tiers),
 * the figure's size, the card's padding. Width is found greedily inside each plan (a part narrows,
 * then loses an ornament: a glyph, the hairline, a cup, the date), height by the search. The first
 * plan that fits is drawn; below a widget's least size, the sparest plan with `fits` false.
 */
import { BAR_ROOM, CUP_TOP, cupBox } from './cup';
import { cleanScale, scaleSteps, spToDp } from './fontScale';
import { baselineOf, lineHeight, textWidth, wrapWords, type WidgetFont } from './fonts';

/** Text sizes in sp at the designed size (scaled by the phone's font size with Android's curve). */
export const TYPE = {
  header: 13,
  unit: 14,
  eaten: 13,
  waterAmount: 20,
  waterUnit: 13,
  waterSub: 12,
  button: 15,
  tile: 13,
  macroName: 12,
  macroValue: 12,
  weekLetter: 11,
  streak: 16,
  streakWord: 11,
  mealName: 12,
  mealValue: 13,
  title: 18,
  line: 13,
} as const;

/** The big figures' sizes in dp (already large: they do not grow with the font size), the first the designed one. */
export const FIGURE_SIZES = [44, 40, 36, 32, 28, 24] as const;
export const GLANCE_FIGURES = [44, 40, 36, 32, 28, 24, 22, 20] as const;
export const WATER_FIGURES = [32, 28, 24, 22, 20, 18, 16] as const;
/** Plans with the taller sizes' extras keep the figure at least this large, and the card at least this roomy. */
const RICH_FIGURE_MIN = 40;
const RICH_PAD_MIN = 10;
/** The card's padding is tried roomy first across every figure size, then tight. */
const PAD_GROUPS = [
  [16, 14, 12],
  [10, 8, 6],
] as const;

/** Letter spacing in em: the figure drawn a little tighter. */
export const FIGURE_TRACKING = -0.6 / 30;

/** The day widget's least width for the day; narrower it is the calories glance. */
export const DAY_MIN_WIDTH = 200;

/** Fixed room in dp. */
export const ROOM = {
  pads: [16, 14, 12, 10, 8, 6] as const,
  /** The header's cup mark, its gap to "Today", and the gap under the header. */
  mark: { width: 10, height: 12 },
  markGap: 6,
  calCups: [36, 28] as const,
  glanceCups: [36, 28] as const,
  waterCup: 24,
  waterWidgetCup: 30,
  /** The water widget's cup on one row (2 x 1), narrower. */
  waterRowCup: 20,
  /** Between a cup and its words. */
  cupGap: 10,
  /** Between the figure and "kcal left", and between "1.48" and "L". */
  unitGap: 6,
  amountUnitGap: 3,
  /** Between the figure's row and the "eaten of" line. */
  eatenGap: 2,
  /** The least height of a cup that stands in the hero. */
  heroCupMin: 40,
  /** Buttons: Android's 48 dp touch size, the words' padding, the glyph and its gap. */
  buttonMinH: 48,
  buttonPadV: 10,
  buttonPads: [12, 8] as const,
  glyph: 18,
  glyphGap: 6,
  buttonGap: 8,
  /** The row of four: an icon over one word. */
  tileMinH: 56,
  tilePadV: 7,
  tilePadH: 4,
  tileGlyph: 20,
  tileGlyphGap: 3,
  /** The macro bars. */
  barH: 6,
  barGap: 3,
  macroColGap: 12,
  macroNameGap: 6,
  /** The week's cups. */
  weekCup: { width: 14, height: 18 },
  weekLetterGap: 2,
  weekMinGap: 3,
  streakGap: 12,
  /** The meals' columns. */
  mealColGap: 8,
  /** The water row under the hero, where the water does not fit beside the calories. */
  underCup: { width: 14, height: 18 },
  underWordGap: 6,
  /** Pixel rounding across the stacked parts. */
  slack: 2,
} as const;

/** The room between rows for a card padding: less in a tighter card. */
export function gapFor(pad: number): number {
  return pad >= 14 ? 12 : pad >= 10 ? 10 : 8;
}

/** Between the header and what follows. */
export function headerGapFor(pad: number): number {
  return pad >= 12 ? 8 : 6;
}

/** One line of text with its box (dp): `width` the room its words take, `room` the box it is drawn in (never narrower). */
export interface LineBox {
  text: string;
  font: WidgetFont;
  /** The size it is drawn at, in dp (font scaling off). */
  size: number;
  /** Letter spacing in em. */
  tracking: number;
  width: number;
  height: number;
  room: number;
}

const measured = new Map<string, number>();
function widthOf(text: string, font: WidgetFont, size: number, tracking: number): number {
  const key = `${font}|${size}|${tracking}|${text}`;
  let w = measured.get(key);
  if (w === undefined) {
    w = textWidth(text, font, size, tracking);
    measured.set(key, w);
  }
  return w;
}

/** A line of `text`; its room is its own width until the layout gives it a column. */
export function box(text: string, font: WidgetFont, size: number, tracking = 0): LineBox {
  const width = widthOf(text, font, size, tracking);
  return { text, font, size, tracking, width, height: lineHeight(font, size), room: width };
}

/** The height of a row where `small` stands on `big`'s baseline, as Android aligns them (the drawing's `baselineRowH`). */
export function baselineRowH(big: LineBox, small: LineBox): number {
  const a = baselineOf(big.font, big.size);
  const b = baselineOf(small.font, small.size);
  return Math.max(a, b) + Math.max(big.height - a, small.height - b);
}

function inRoom(b: LineBox, room: number): LineBox {
  return { ...b, room };
}

/** Text sizes in dp at `scale`, whole numbers (the drawing's size steps are whole dp). */
export function sizesAt(scale: number): Record<keyof typeof TYPE, number> {
  const out = {} as Record<keyof typeof TYPE, number>;
  for (const k of Object.keys(TYPE) as (keyof typeof TYPE)[]) out[k] = Math.max(1, Math.round(spToDp(TYPE[k], scale)));
  return out;
}

// ------------------------------------------------------------------ the parts

export interface HeaderLayout {
  h: number;
  title: LineBox;
  date: LineBox | null;
  mark: { width: number; height: number };
}

function header(title: string, date: string | null, inner: number, size: number): HeaderLayout | null {
  const mark = cupBox(ROOM.mark.width, ROOM.mark.height);
  const t = box(title, 'strong', size);
  const lead = mark.width + ROOM.markGap + t.width;
  if (lead > inner) return null;
  const d = date ? box(date, 'words', size) : null;
  const showDate = !!d && lead + 12 + d.width <= inner;
  return { h: Math.max(t.height, mark.height), title: t, date: showDate ? d : null, mark: ROOM.mark };
}

/** A button: its words in a box, with or without its glyph beside (or over) them. */
export interface ButtonLayout {
  key: 'glass' | 'log' | 'search' | 'photo' | 'repeat';
  label: LineBox;
  glyph: boolean;
  /** Its width (its share of the row) and height. */
  w: number;
  h: number;
  padH: number;
}

/** The first of `labels` that fits a button `w` wide, with its glyph where that fits too. */
function fitButton(key: ButtonLayout['key'], labels: string[], w: number, size: number): ButtonLayout | null {
  for (const text of labels) {
    const label = box(text, 'strong', size);
    for (const padH of ROOM.buttonPads) {
      const room = w - 2 * padH;
      if (ROOM.glyph + ROOM.glyphGap + label.width <= room) return { key, label: inRoom(label, label.width), glyph: true, w, h: Math.max(ROOM.buttonMinH, label.height + 2 * ROOM.buttonPadV), padH };
    }
    for (const padH of ROOM.buttonPads) {
      if (label.width <= w - 2 * padH) return { key, label: inRoom(label, label.width), glyph: false, w, h: Math.max(ROOM.buttonMinH, label.height + 2 * ROOM.buttonPadV), padH };
    }
  }
  return null;
}

/** The narrowest a button can be for its first label that fits nothing else: its words and the narrow padding. */
function naturalButton(key: ButtonLayout['key'], text: string, size: number): ButtonLayout {
  const label = box(text, 'strong', size);
  const glyphW = ROOM.glyph + ROOM.glyphGap;
  const padH = ROOM.buttonPads[0];
  return { key, label, glyph: true, w: label.width + glyphW + 2 * padH, h: Math.max(ROOM.buttonMinH, label.height + 2 * ROOM.buttonPadV), padH };
}

/** A tile of the row of four: its glyph over its one word. */
function fitTile(key: ButtonLayout['key'], labels: string[], w: number, size: number): ButtonLayout | null {
  for (const text of labels) {
    const label = box(text, 'strong', size);
    if (label.width <= w - 2 * ROOM.tilePadH) {
      return { key, label: inRoom(label, label.width), glyph: true, w, h: Math.max(ROOM.tileMinH, ROOM.tileGlyph + ROOM.tileGlyphGap + label.height + 2 * ROOM.tilePadV), padH: ROOM.tilePadH };
    }
  }
  return null;
}

// ------------------------------------------------------------------ the day widget

/** The words the day widget draws, as drawn. */
export interface DayTexts {
  header: string;
  /** "Wed, Nov 25". */
  date: string;
  /** "2,239". */
  figure: string;
  /** "left" or "above", after "kcal". */
  word: string;
  /** "782 eaten of 3,020" or "Nothing logged yet". */
  eaten: string;
  /** "1.48", "L", "of 3.3 L": the water figures beside the calories. */
  amount: string;
  unit: string;
  ofGoal: string;
  /** "Water" and "1.48 of 3.3 L": the row under the hero where the water does not fit beside. */
  waterWord: string;
  waterLine: string;
  /** "+ 250 ml", or the Undo in its place ("Undo 250 ml", then "Undo"). */
  glass: string[];
  /** "Log lunch", then "Log". */
  log: string[];
  search: string;
  photo: string;
  repeat: string;
  /** No food logged: the log button leads. */
  empty: boolean;
  macros: { name: string; value: string }[] | null;
  week: { letters: string[]; today: number } | null;
  streak: { figure: string; word: string } | null;
  meals: { name: string; value: string }[] | null;
}

export interface HeroLayout {
  h: number;
  calCup: { width: number; height: number } | null;
  figure: LineBox;
  units: 'inline' | 'stacked';
  /** "kcal left" on the figure's line, or "kcal" over "left". */
  unitsLine: LineBox;
  kcal: LineBox;
  word: LineBox;
  figureH: number;
  /** For stacked units: how far their column stands above the row's foot, so "left" sits on the figure's baseline. */
  unitsDrop: number;
  eaten: LineBox | null;
  calTextH: number;
  water: 'beside' | 'under' | 'none';
  divider: boolean;
  waterCup: { width: number; height: number } | null;
  amount: LineBox;
  unit: LineBox;
  ofGoal: LineBox;
  waterTextW: number;
  waterTextH: number;
  /** The width the hero's own parts take (for the buttons beside it on a wide, short widget). */
  natural: number;
}

export interface UnderLayout {
  h: number;
  cup: { width: number; height: number } | null;
  word: LineBox | null;
  line: LineBox;
}

export interface MacrosLayout {
  h: number;
  colW: number;
  stacked: boolean;
  cols: { name: LineBox; value: LineBox }[];
  lineH: number;
}

export interface WeekLayout {
  h: number;
  cup: { width: number; height: number };
  slotW: number;
  letters: LineBox[];
  streak: { figure: LineBox; word: LineBox; w: number } | null;
  /** The width the seven cups take. */
  cupsW: number;
}

export interface MealsLayout {
  h: number;
  colW: number;
  cols: { name: LineBox; value: LineBox }[];
}

export interface DayLayout {
  kind: 'day';
  fits: boolean;
  scale: number;
  pad: number;
  gap: number;
  header: HeaderLayout | null;
  headerGap: number;
  hero: HeroLayout;
  under: UnderLayout | null;
  macros: MacrosLayout | null;
  week: WeekLayout | null;
  meals: MealsLayout | null;
  actions: { style: 'two' | 'stacked' | 'four' | 'beside'; h: number; buttons: ButtonLayout[] };
  used: number;
  lines: LineBox[];
}

type Actions = DayLayout['actions']['style'];
interface Plan {
  macros: boolean;
  week: boolean;
  meals: boolean;
  actions: Actions;
}

/** What the day shows, richest first. */
export const PLANS: readonly Plan[] = [
  { macros: true, week: true, meals: true, actions: 'four' },
  { macros: true, week: true, meals: false, actions: 'four' },
  { macros: true, week: true, meals: false, actions: 'two' },
  { macros: true, week: false, meals: false, actions: 'four' },
  { macros: true, week: false, meals: false, actions: 'two' },
  // With large text the macros' figures may not fit their thirds: the week and the meals still can.
  { macros: false, week: true, meals: true, actions: 'two' },
  { macros: false, week: true, meals: false, actions: 'two' },
  { macros: false, week: false, meals: false, actions: 'two' },
  { macros: false, week: false, meals: false, actions: 'beside' },
  { macros: false, week: false, meals: false, actions: 'stacked' },
];

/** What is given up for height, in order: the "eaten of" line, then the header, then the water figures (the glass stays). */
export const DAY_TIERS = [
  { eaten: true, header: true, water: true },
  { eaten: false, header: true, water: true },
  { eaten: false, header: false, water: true },
  { eaten: false, header: false, water: false },
] as const;

function hero(t: DayTexts, inner: number, s: ReturnType<typeof sizesAt>, fig: number, gap: number, tier: (typeof DAY_TIERS)[number]): { hero: HeroLayout; under: UnderLayout | null } | null {
  const figure = box(t.figure, 'numbers', fig, FIGURE_TRACKING);
  const unitsLine = box(`kcal ${t.word}`, 'strong', s.unit);
  const kcal = box('kcal', 'strong', s.unit);
  const word = box(t.word, 'strong', s.unit);
  const eatenBox = box(t.eaten, 'words', s.eaten);
  const amount = box(t.amount, 'numbers', s.waterAmount);
  const unit = box(t.unit, 'strong', s.waterUnit);
  const ofGoal = box(t.ofGoal, 'words', s.waterSub);
  const stackedW = Math.max(kcal.width, word.width);
  const figBase = baselineOf('numbers', fig);
  const figDesc = figure.height - figBase;
  const unitBase = baselineOf('strong', s.unit);
  const unitDesc = unitsLine.height - unitBase;
  const waterTextW = Math.max(amount.width + ROOM.amountUnitGap + unit.width, ofGoal.width);
  const waterTextH = baselineRowH(amount, unit) + ofGoal.height;
  const waterCupBox = cupBox(ROOM.waterCup, 30).width;

  const calNeed = (units: 'inline' | 'stacked') => figure.width + ROOM.unitGap + (units === 'inline' ? unitsLine.width : stackedW);
  const make = (units: 'inline' | 'stacked', calCupW: number | null, water: HeroLayout['water'], divider: boolean, waterCup: boolean, withEaten: boolean): { hero: HeroLayout; under: UnderLayout | null } | null => {
    const calCupBoxW = calCupW ? cupBox(calCupW, 40).width + ROOM.cupGap : 0;
    const waterW = water === 'beside' ? (divider ? 2 * gap + 1 : gap) + (waterCup ? waterCupBox + ROOM.cupGap : 0) + waterTextW : 0;
    const calTextW = inner - calCupBoxW - waterW;
    if (calNeed(units) > calTextW) return null;
    const eaten = withEaten && eatenBox.width <= calTextW ? inRoom(eatenBox, calTextW) : null;
    if (withEaten && !eaten) return null;
    const figureH = units === 'inline' ? Math.max(figBase, unitBase) + Math.max(figDesc, unitDesc) : Math.max(figure.height, kcal.height + word.height + Math.max(0, figDesc - unitDesc));
    const unitsDrop = units === 'stacked' ? Math.max(0, figDesc - unitDesc) : 0;
    const calTextH = figureH + (eaten ? ROOM.eatenGap + eaten.height : 0);
    const h = Math.max(calTextH, water === 'beside' ? waterTextH : 0, ROOM.heroCupMin);
    let under: UnderLayout | null = null;
    if (water === 'under') {
      const line = box(t.waterLine, 'strong', s.waterUnit);
      const wordBox = box(t.waterWord, 'words', s.waterUnit);
      const cupW = cupBox(ROOM.underCup.width, ROOM.underCup.height).width + ROOM.underWordGap;
      const options = [
        { cup: true, word: true },
        { cup: false, word: true },
        { cup: true, word: false },
        { cup: false, word: false },
      ];
      const pick = options.find((o) => (o.cup ? cupW : 0) + (o.word ? wordBox.width + ROOM.underWordGap : 0) + line.width <= inner);
      if (!pick) return null;
      const lineH = Math.max(line.height, wordBox.height);
      under = {
        h: Math.max(lineH, pick.cup ? ROOM.underCup.height + CUP_TOP : 0),
        cup: pick.cup ? ROOM.underCup : null,
        word: pick.word ? wordBox : null,
        line: inRoom(line, line.width),
      };
    }
    return {
      hero: {
        h,
        calCup: calCupW ? { width: calCupW, height: Math.max(16, h - CUP_TOP) } : null,
        figure,
        units,
        unitsLine,
        kcal: inRoom(kcal, stackedW),
        word: inRoom(word, stackedW),
        figureH,
        unitsDrop,
        eaten,
        calTextH,
        water,
        divider,
        waterCup: water === 'beside' && waterCup ? { width: ROOM.waterCup, height: Math.max(16, Math.min(44, waterTextH - CUP_TOP)) } : null,
        amount,
        unit,
        ofGoal: inRoom(ofGoal, Math.max(ofGoal.width, waterTextW)),
        waterTextW,
        waterTextH,
        natural: calCupBoxW + calNeed(units) + waterW,
      },
      under,
    };
  };

  // The calorie cup is the last thing given up for width: the water goes under the figures first.
  const waters: HeroLayout['water'][] = tier.water ? ['beside', 'under'] : ['none'];
  for (const cups of [ROOM.calCups, [null]] as const) {
    for (const water of waters) {
      for (const calCupW of cups) {
        for (const units of ['inline', 'stacked'] as const) {
          const besides = water === 'beside' ? [[true, true], [false, true], [false, false]] : [[false, false]];
          for (const [divider, waterCup] of besides) {
            const got = make(units, calCupW, water, divider, waterCup, tier.eaten);
            if (got) return got;
          }
        }
      }
    }
  }
  return null;
}

function macrosLayout(m: NonNullable<DayTexts['macros']>, inner: number, s: ReturnType<typeof sizesAt>): MacrosLayout | null {
  const colW = (inner - 2 * ROOM.macroColGap) / 3;
  const cols = m.map((c) => ({ name: box(c.name, 'words', s.macroName), value: box(c.value, 'strong', s.macroValue) }));
  if (cols.some((c) => c.value.width > colW || c.name.width > colW)) return null;
  const inline = cols.every((c) => c.name.width + ROOM.macroNameGap + c.value.width <= colW);
  const lineH = Math.max(cols[0].name.height, cols[0].value.height);
  const textH = inline ? lineH : 2 * lineH;
  return {
    h: textH + ROOM.barGap + ROOM.barH + 2 * BAR_ROOM,
    colW,
    stacked: !inline,
    cols: cols.map((c) => ({ name: inRoom(c.name, inline ? c.name.width : colW), value: inRoom(c.value, inline ? c.value.width : colW) })),
    lineH,
  };
}

function weekLayout(wk: NonNullable<DayTexts['week']>, streak: DayTexts['streak'], inner: number, s: ReturnType<typeof sizesAt>): WeekLayout | null {
  const cup = cupBox(ROOM.weekCup.width, ROOM.weekCup.height);
  const letters = wk.letters.map((l, i) => box(l, i === wk.today ? 'strong' : 'words', s.weekLetter));
  const slotW = Math.max(cup.width, ...letters.map((l) => l.width));
  const cupsMin = 7 * slotW + 6 * ROOM.weekMinGap;
  const st = streak ? { figure: box(streak.figure, 'numbers', s.streak), word: box(streak.word, 'words', s.streakWord) } : null;
  const stW = st ? Math.max(st.figure.width, st.word.width) : 0;
  const withStreak = !!st && cupsMin + ROOM.streakGap + stW <= inner;
  if (cupsMin > inner) return null;
  const cupsH = cup.height + ROOM.weekLetterGap + letters[0].height;
  const stH = withStreak && st ? st.figure.height + st.word.height : 0;
  // The cups keep their slots; spare width goes between them, up to a comfortable spread.
  const room = inner - (withStreak ? ROOM.streakGap + stW : 0);
  const cupsW = Math.min(room, 7 * slotW + 6 * 14);
  return {
    h: Math.max(cupsH, stH),
    cup: ROOM.weekCup,
    slotW,
    letters: letters.map((l) => inRoom(l, slotW)),
    streak: withStreak && st ? { figure: inRoom(st.figure, stW), word: inRoom(st.word, stW), w: stW } : null,
    cupsW,
  };
}

function mealsLayout(m: NonNullable<DayTexts['meals']>, inner: number, s: ReturnType<typeof sizesAt>): MealsLayout | null {
  const colW = (inner - 3 * ROOM.mealColGap) / 4;
  const cols = m.map((c) => ({ name: box(c.name, 'words', s.mealName), value: box(c.value, 'strong', s.mealValue) }));
  if (cols.some((c) => c.name.width > colW || c.value.width > colW)) return null;
  return { h: cols[0].name.height + cols[0].value.height, colW, cols: cols.map((c) => ({ name: inRoom(c.name, colW), value: inRoom(c.value, colW) })) };
}

function actionsLayout(t: DayTexts, style: Actions, inner: number, s: ReturnType<typeof sizesAt>, heroNatural: number, gap: number): DayLayout['actions'] | null {
  const order = <T>(glass: T, log: T): T[] => (t.empty ? [log, glass] : [glass, log]);
  if (style === 'four') {
    const w = (inner - 3 * ROOM.buttonGap) / 4;
    const tiles = [
      fitTile('glass', t.glass.length > 1 ? t.glass.slice(1) : t.glass, w, s.tile),
      fitTile('search', [t.search], w, s.tile),
      fitTile('photo', [t.photo], w, s.tile),
      fitTile('repeat', [t.repeat], w, s.tile),
    ];
    if (tiles.some((b) => !b)) return null;
    const bs = tiles as ButtonLayout[];
    const h = Math.max(...bs.map((b) => b.h));
    return { style, h, buttons: bs.map((b) => ({ ...b, h })) };
  }
  if (style === 'beside') {
    // The two buttons at their own width, beside the hero.
    const glass = naturalButton('glass', t.glass[0], s.button);
    const log = naturalButton('log', t.log[0], s.button);
    const w = glass.w + ROOM.buttonGap + log.w;
    if (heroNatural + gap + w > inner + 0.01) return null;
    const h = Math.max(glass.h, log.h);
    return { style, h, buttons: order({ ...glass, h, label: inRoom(glass.label, glass.label.width) }, { ...log, h, label: inRoom(log.label, log.label.width) }) };
  }
  const w = style === 'two' ? (inner - ROOM.buttonGap) / 2 : inner;
  const glass = fitButton('glass', t.glass, w, s.button);
  const log = fitButton('log', t.log, w, s.button);
  if (!glass || !log) return null;
  const h = Math.max(glass.h, log.h);
  const bs = order({ ...glass, h }, { ...log, h });
  return { style, h: style === 'two' ? h : 2 * h + ROOM.buttonGap, buttons: bs };
}

interface DayAttempt {
  width: number;
  height: number;
  scale: number;
  tier: (typeof DAY_TIERS)[number];
  plan: Plan;
  figure: number;
  pad: number;
}

function buildDay(t: DayTexts, a: DayAttempt): DayLayout | null {
  const s = sizesAt(a.scale);
  const inner = a.width - 2 * a.pad;
  const gap = gapFor(a.pad);
  const hg = headerGapFor(a.pad);
  const head = a.tier.header ? header(t.header, t.date, inner, s.header) : null;
  if (a.tier.header && !head) return null;
  // Beside the hero (a wide, short widget) the two buttons take their own width first.
  const besideW = a.plan.actions === 'beside' ? naturalButton('glass', t.glass[0], s.button).w + ROOM.buttonGap + naturalButton('log', t.log[0], s.button).w + gap : 0;
  const h = hero(t, inner - besideW, s, a.figure, gap, a.tier);
  if (!h) return null;
  if (a.plan.actions === 'beside' && h.under) return null;
  const macros = a.plan.macros ? (t.macros ? macrosLayout(t.macros, inner, s) : null) : null;
  if (a.plan.macros && !macros) return null;
  const week = a.plan.week ? (t.week ? weekLayout(t.week, t.streak, inner, s) : null) : null;
  if (a.plan.week && !week) return null;
  const meals = a.plan.meals ? (t.meals ? mealsLayout(t.meals, inner, s) : null) : null;
  if (a.plan.meals && !meals) return null;
  const actions = actionsLayout(t, a.plan.actions, inner, s, h.hero.natural, gap);
  if (!actions) return null;
  const heroRowH = a.plan.actions === 'beside' ? Math.max(h.hero.h, actions.h) : h.hero.h;
  const used =
    2 * a.pad +
    (head ? head.h + hg : 0) +
    heroRowH +
    (h.under ? gap + h.under.h : 0) +
    (macros ? gap + macros.h : 0) +
    (week ? gap + week.h : 0) +
    (meals ? gap + meals.h : 0) +
    (a.plan.actions === 'beside' ? 0 : gap + actions.h) +
    ROOM.slack;
  const hero_ = h.hero;
  const lines: LineBox[] = [
    ...(head ? [head.title, ...(head.date ? [head.date] : [])] : []),
    hero_.figure,
    ...(hero_.units === 'inline' ? [hero_.unitsLine] : [hero_.kcal, hero_.word]),
    ...(hero_.eaten ? [hero_.eaten] : []),
    ...(hero_.water === 'beside' ? [hero_.amount, hero_.unit, hero_.ofGoal] : []),
    ...(h.under ? [h.under.line, ...(h.under.word ? [h.under.word] : [])] : []),
    ...(macros ? macros.cols.flatMap((c) => [c.name, c.value]) : []),
    ...(week ? [...week.letters, ...(week.streak ? [week.streak.figure, week.streak.word] : [])] : []),
    ...(meals ? meals.cols.flatMap((c) => [c.name, c.value]) : []),
    ...actions.buttons.map((b) => b.label),
  ];
  return { kind: 'day', fits: used <= a.height, scale: a.scale, pad: a.pad, gap, header: head, headerGap: hg, hero: hero_, under: h.under, macros, week, meals, actions, used, lines };
}

/** The day widget's layout for `width` x `height` dp at `fontScale`; null where the day does not fit at all (the glance is drawn). */
export function dayLayout(width: number, height: number, fontScale: number, t: DayTexts): DayLayout | null {
  const w = Math.max(1, width || 0);
  const h = Math.max(1, height || 0);
  if (w < DAY_MIN_WIDTH) return null;
  for (const scale of scaleSteps(fontScale)) {
    for (const tier of DAY_TIERS) {
      for (const plan of PLANS) {
        const rich = plan.macros || plan.week || plan.meals;
        if (rich && (!tier.header || !tier.water)) continue;
        for (const pads of PAD_GROUPS) {
          for (const figure of FIGURE_SIZES) {
            if (rich && figure < RICH_FIGURE_MIN) continue;
            for (const pad of pads) {
              if (rich && pad < RICH_PAD_MIN) continue;
              const got = buildDay(t, { width: w, height: h, scale, tier, plan, figure, pad });
              if (got?.fits) return got;
            }
          }
        }
      }
    }
  }
  return null;
}

// ------------------------------------------------------------------ the calories glance

export interface GlanceTexts {
  header: string;
  figure: string;
  /** "kcal left" or "kcal above". */
  units: string;
  /** "of 2,160". */
  of: string;
}

export interface GlanceLayout {
  kind: 'glance';
  fits: boolean;
  scale: number;
  pad: number;
  header: HeaderLayout | null;
  headerGap: number;
  cup: { width: number; height: number } | null;
  figure: LineBox;
  units: LineBox;
  of: LineBox | null;
  textW: number;
  textH: number;
  bodyH: number;
  used: number;
  lines: LineBox[];
}

const GLANCE_TIERS = [
  { header: true, of: true },
  { header: true, of: false },
  { header: false, of: true },
  { header: false, of: false },
] as const;

function buildGlance(t: GlanceTexts, width: number, height: number, scale: number, tier: (typeof GLANCE_TIERS)[number], fig: number, pad: number, cups: readonly (number | null)[], force = false): GlanceLayout | null {
  const s = sizesAt(scale);
  const inner = width - 2 * pad;
  const hg = headerGapFor(pad);
  const head = tier.header ? header(t.header, null, inner, s.header) : null;
  if (tier.header && !head && !force) return null;
  const figure = box(t.figure, 'numbers', fig, FIGURE_TRACKING);
  const units = box(t.units, 'strong', s.unit);
  const of = box(t.of, 'words', s.eaten);
  for (const cupW of cups) {
    const textW = inner - (cupW ? cupBox(cupW, 40).width + ROOM.cupGap : 0);
    if ((figure.width > textW || units.width > textW) && !(force && cupW === null)) continue;
    const showOf = tier.of && of.width <= textW;
    if (tier.of && !showOf && !force) continue;
    const textH = figure.height + units.height + (showOf ? of.height : 0);
    const bodyH = Math.max(textH, cupW ? ROOM.heroCupMin : 0);
    const used = 2 * pad + (head ? head.h + hg : 0) + bodyH + ROOM.slack;
    const roomBody = height - 2 * pad - (head ? head.h + hg : 0) - ROOM.slack;
    const lines = [...(head ? [head.title] : []), inRoom(figure, Math.max(figure.width, textW)), inRoom(units, Math.max(units.width, textW)), ...(showOf ? [inRoom(of, textW)] : [])];
    return {
      kind: 'glance',
      fits: used <= height && figure.width <= textW && units.width <= textW,
      scale,
      pad,
      header: head,
      headerGap: hg,
      cup: cupW ? { width: cupW, height: Math.max(16, roomBody - CUP_TOP) } : null,
      figure: lines[head ? 1 : 0],
      units: lines[head ? 2 : 1],
      of: showOf ? lines[lines.length - 1] : null,
      textW,
      textH,
      bodyH: Math.max(bodyH, roomBody),
      used,
      lines,
    };
  }
  return null;
}

/** The calories glance for `width` x `height` dp at `fontScale`: the first plan that fits, else the sparest with `fits` false. */
export function glanceLayout(width: number, height: number, fontScale: number, t: GlanceTexts): GlanceLayout {
  const w = Math.max(1, width || 0);
  const h = Math.max(1, height || 0);
  const steps = scaleSteps(fontScale);
  for (const scale of steps) {
    for (const tier of GLANCE_TIERS) {
      // The tall cup is the glance: the figure steps down before the cup goes.
      for (const cups of [ROOM.glanceCups, [null]] as const) {
        for (const fig of GLANCE_FIGURES) {
          for (const pad of ROOM.pads) {
            const got = buildGlance(t, w, h, scale, tier, fig, pad, cups);
            if (got?.fits) return got;
          }
        }
      }
    }
  }
  const last = steps[steps.length - 1] ?? cleanScale(fontScale);
  return buildGlance(t, w, h, last, GLANCE_TIERS[3], GLANCE_FIGURES[GLANCE_FIGURES.length - 1], ROOM.pads[ROOM.pads.length - 1], [null], true)!;
}

/** The day widget at any size: the day where it fits, else the calories glance. */
export function todayLayout(width: number, height: number, fontScale: number, day: DayTexts, glance: GlanceTexts): DayLayout | GlanceLayout {
  return dayLayout(width, height, fontScale, day) ?? glanceLayout(width, height, fontScale, glance);
}

// ------------------------------------------------------------------ the water widget

export interface WaterTexts {
  header: string;
  amount: string;
  unit: string;
  /** "of 3.3 L · 1.82 L left", then "of 3.3 L". */
  sub: string[];
  glass: string[];
}

export interface WaterLayout {
  kind: 'water';
  fits: boolean;
  scale: number;
  pad: number;
  gap: number;
  style: 'tall' | 'row';
  header: HeaderLayout | null;
  headerGap: number;
  cup: { width: number; height: number } | null;
  /** Whether the figures are drawn (one row tall, they give way before the glass). */
  figures: boolean;
  amount: LineBox;
  unit: LineBox;
  sub: LineBox | null;
  figuresH: number;
  figuresW: number;
  button: ButtonLayout;
  used: number;
  lines: LineBox[];
}

/**
 * What the water widget shows, richest first: tall (the header, the cup and figures, the glass under
 * them) with the long line, the short one, none; then one row (the cup, the figures and the glass side
 * by side), giving up the line, the figures and the cup in turn; then tall without the header. `sub` is
 * the index of the line under the amount (0 the long one, 1 the short one), or null for none.
 */
const WATER_PLANS = [
  { style: 'tall', header: true, cup: true, figures: true, sub: 0 },
  { style: 'tall', header: true, cup: true, figures: true, sub: 1 },
  { style: 'tall', header: true, cup: false, figures: true, sub: 0 },
  { style: 'tall', header: true, cup: false, figures: true, sub: 1 },
  { style: 'tall', header: true, cup: true, figures: true, sub: null },
  { style: 'row', header: false, cup: true, figures: true, sub: 1 },
  { style: 'row', header: false, cup: true, figures: true, sub: null },
  { style: 'row', header: false, cup: false, figures: true, sub: 1 },
  { style: 'row', header: false, cup: false, figures: true, sub: null },
  { style: 'row', header: false, cup: true, figures: false, sub: null },
  { style: 'tall', header: false, cup: false, figures: true, sub: 1 },
  { style: 'tall', header: false, cup: false, figures: true, sub: null },
  { style: 'row', header: false, cup: false, figures: false, sub: null },
] as const;
type WaterPlan = (typeof WATER_PLANS)[number];

function buildWater(t: WaterTexts, width: number, height: number, scale: number, p: WaterPlan, fig: number, pad: number): WaterLayout | null {
  const s = sizesAt(scale);
  const inner = width - 2 * pad;
  const gap = gapFor(pad);
  const hg = headerGapFor(pad);
  const head = p.header ? header(t.header, null, inner, s.header) : null;
  if (p.header && !head) return null;
  const amount = box(t.amount, 'numbers', fig, FIGURE_TRACKING);
  const unit = box(t.unit, 'strong', s.unit);
  const amountW = amount.width + ROOM.amountUnitGap + unit.width;
  const amountH = baselineRowH(amount, unit);
  const cupSide = p.style === 'row' ? ROOM.waterRowCup : ROOM.waterWidgetCup;
  const cupW = p.cup ? cupBox(cupSide, 40).width + (p.style === 'row' ? ROOM.buttonGap : ROOM.cupGap) : 0;
  const sub = p.figures && p.sub !== null && t.sub[p.sub] ? box(t.sub[p.sub], 'words', s.waterSub) : null;
  if (p.figures && p.sub !== null && !sub) return null;
  const figW = p.figures ? Math.max(amountW, sub ? sub.width : 0) : 0;
  const figuresH = p.figures ? amountH + (sub ? sub.height : 0) : 0;

  if (p.style === 'tall') {
    const button = fitButton('glass', t.glass, inner, s.button);
    if (!button || cupW + figW > inner) return null;
    const bodyH = Math.max(figuresH, p.cup ? ROOM.heroCupMin : 0);
    const used = 2 * pad + (head ? head.h + hg : 0) + bodyH + gap + button.h + ROOM.slack;
    const subBox = sub ? inRoom(sub, inner - cupW) : null;
    return {
      kind: 'water',
      fits: used <= height,
      scale,
      pad,
      gap,
      style: 'tall',
      header: head,
      headerGap: hg,
      cup: p.cup ? { width: ROOM.waterWidgetCup, height: Math.max(16, bodyH - CUP_TOP) } : null,
      figures: true,
      amount,
      unit,
      sub: subBox,
      figuresH: bodyH,
      figuresW: inner - cupW,
      button,
      used,
      lines: [...(head ? [head.title] : []), amount, unit, ...(subBox ? [subBox] : []), button.label],
    };
  }

  // One row: the cup, the figures and the glass side by side.
  for (const label of t.glass) {
    const nat = box(label, 'strong', s.button);
    for (const padH of ROOM.buttonPads) {
      for (const glyph of [true, false]) {
        const bw = nat.width + (glyph ? ROOM.glyph + ROOM.glyphGap : 0) + 2 * padH;
        const rest = inner - cupW - (p.figures ? figW + ROOM.buttonGap : 0);
        if (bw > rest) continue;
        const buttonH = Math.max(ROOM.buttonMinH, nat.height + 2 * ROOM.buttonPadV);
        const rowH = Math.max(figuresH, buttonH, p.cup ? ROOM.heroCupMin : 0);
        const used = 2 * pad + rowH + ROOM.slack;
        const button: ButtonLayout = { key: 'glass', label: inRoom(nat, nat.width), glyph, w: rest, h: buttonH, padH };
        const subBox = sub ? inRoom(sub, figW) : null;
        return {
          kind: 'water',
          fits: used <= height,
          scale,
          pad,
          gap,
          style: 'row',
          header: null,
          headerGap: hg,
          cup: p.cup ? { width: ROOM.waterRowCup, height: Math.max(16, Math.min(rowH, 56) - CUP_TOP) } : null,
          figures: p.figures,
          amount,
          unit,
          sub: subBox,
          figuresH,
          figuresW: figW,
          button,
          used,
          lines: [...(p.figures ? [amount, unit, ...(subBox ? [subBox] : [])] : []), button.label],
        };
      }
    }
  }
  return null;
}

/** The water widget's layout for `width` x `height` dp at `fontScale`: the first plan that fits, else the sparest with `fits` false. */
export function waterLayout(width: number, height: number, fontScale: number, t: WaterTexts): WaterLayout {
  const w = Math.max(1, width || 0);
  const h = Math.max(1, height || 0);
  const steps = scaleSteps(fontScale);
  for (const scale of steps) {
    for (const p of WATER_PLANS) {
      for (const pads of PAD_GROUPS) {
        for (const fig of WATER_FIGURES) {
          for (const pad of pads) {
            const got = buildWater(t, w, h, scale, p, fig, pad);
            if (got?.fits) return got;
          }
        }
      }
    }
  }
  const last = steps[steps.length - 1] ?? cleanScale(fontScale);
  const sparest = buildWater(t, w, h, last, WATER_PLANS[WATER_PLANS.length - 1], WATER_FIGURES[WATER_FIGURES.length - 1], 6);
  if (sparest) return sparest;
  // Narrower than the glass's own words: the glass alone, marked as not fitting.
  const s = sizesAt(last);
  const label = box(t.glass[t.glass.length - 1], 'strong', s.button);
  const button: ButtonLayout = { key: 'glass', label: inRoom(label, Math.max(label.width, w - 12)), glyph: false, w: w - 12, h: ROOM.buttonMinH, padH: 0 };
  return { kind: 'water', fits: false, scale: last, pad: 6, gap: 8, style: 'row', header: null, headerGap: 6, cup: null, figures: false, amount: box(t.amount, 'numbers', 16), unit: box(t.unit, 'strong', s.unit), sub: null, figuresH: 0, figuresW: 0, button, used: 12 + ROOM.buttonMinH, lines: [button.label] };
}

// ------------------------------------------------------------------ the message

/** The message drawing ("Set up HealthCal", "Not saved"): its title and line broken into lines, and its one button where there is room. */
export interface MessageLayout {
  kind: 'message';
  fits: boolean;
  scale: number;
  pad: number;
  textW: number;
  title: LineBox[];
  line: LineBox[];
  /** The empty cup beside the words, left out where a word of the title would not fit beside it. */
  cup: { width: number; height: number } | null;
  button: ButtonLayout | null;
  gap: number;
  used: number;
  lines: LineBox[];
}

const MESSAGE_CUP = { width: 26, height: 38 };
const MESSAGE_CUP_GAP = 12;
/** Between the title and the line under it. */
const MESSAGE_GAP = 2;
const MESSAGE_TIERS = [
  { line: true, button: true },
  { line: false, button: true },
  { line: true, button: false },
  { line: false, button: false },
] as const;

/** The message drawing's layout for `width` x `height` dp at `fontScale`: the largest step at which every line fits. */
export function messageLayout(width: number, height: number, fontScale: number, title: string, line: string, button: string): MessageLayout {
  const w = Math.max(1, width || 0);
  const h = Math.max(1, height || 0);
  let result: MessageLayout | null = null;
  for (const scale of scaleSteps(fontScale)) {
    const s = sizesAt(scale);
    for (const tier of MESSAGE_TIERS) {
      for (const [pad, withCup] of [[16, true], [12, true], [8, true], [6, true], [12, false], [6, false]] as const) {
        const inner = w - 2 * pad;
        const gap = gapFor(pad);
        const textW = inner - (withCup ? cupBox(MESSAGE_CUP.width, MESSAGE_CUP.height).width + MESSAGE_CUP_GAP : 0);
        const titles = wrapWords(title, 'numbers', s.title, textW).map((t) => inRoom(box(t, 'numbers', s.title), textW));
        const lines = tier.line ? wrapWords(line, 'words', s.line, textW).map((t) => inRoom(box(t, 'words', s.line), textW)) : [];
        const btn = tier.button ? fitButton('log', [button], inner, s.button) : null;
        if (tier.button && !btn) continue;
        const textH = titles.reduce((n, b) => n + b.height, 0) + (lines.length ? MESSAGE_GAP + lines.reduce((n, b) => n + b.height, 0) : 0);
        const used = 2 * pad + Math.max(textH, withCup ? MESSAGE_CUP.height + CUP_TOP : 0) + (btn ? gap + btn.h : 0) + ROOM.slack;
        const wide = [...titles, ...lines].every((b) => b.width <= textW);
        result = { kind: 'message', fits: wide && used <= h, scale, pad, textW, title: titles, line: lines, cup: withCup ? MESSAGE_CUP : null, button: btn, gap, used, lines: [...titles, ...lines, ...(btn ? [btn.label] : [])] };
        if (result.fits) return result;
      }
    }
  }
  return result!;
}

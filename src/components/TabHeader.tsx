import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';

import { CoachEntry } from '@/features/coach/CoachEntry';
import { useCoachMovedToast } from '@/features/coach/movedToast';
import { FriendsEntry } from '@/features/friends/FriendsEntry';
import { fitsRoom } from '@/features/today/fit';
import { tabTitleFit } from '@/features/today/greetingTitle';
import { MeasureWidth, useMeasureKey } from '@/features/today/MeasureWidth';
import { formatShortDate, fromISODate } from '@/lib/dates';
import { useProfile } from '@/store/selectors';
import { cupFor, MAX_CONTENT_WIDTH, spacing as SPACING, useDrawnFontSize, useTheme, useVeryLargeText } from '@/theme';
import { ANDROID_TOUCH, PressableScale, Text, useGrownText } from '@/ui';

export type TabName = 'today' | 'diary' | 'train' | 'progress';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * The header's three cups (Coach, Friends, profile): 36 px visible, 8 px apart, each 44 x 44 px to
 * touch (4 px past the cup on every side). At 44 px from centre to centre the touch areas meet and never
 * overlap, so a tap between two cups goes to the nearer one and every cup keeps the full 44 px target.
 * On Android, and in a browser on an Android phone used by touch (`ANDROID_TOUCH`), the kit grows a
 * fixed-size control's area to 48 (`androidSlop` in @/ui's Pressable), so there the cups are 12 apart: at
 * 48 from centre to centre those areas meet without overlapping too (the title's room, `tabTitleRoom`, is
 * 8 px less there).
 */
export const HEADER_CUP = 36;
const CUP_GAP = ANDROID_TOUCH ? 12 : 8;
export const HEADER_SLOP = { top: 4, bottom: 4, left: CUP_GAP / 2, right: CUP_GAP / 2 };
/** The title's line box: the same 32 px at every width, so the header's text block is 52 px and starts 8 px down on every tab and width. */
const TITLE_LINE = 32;

/**
 * A day as a tab overline: 'Sunday, Nov 15', or with `short` 'Sun, Nov 15' for a window under
 * 360 px. Today and the diary write it the same way.
 */
export function tabDay(date: string, short = false): string {
  const day = WEEKDAYS[fromISODate(date).getDay()];
  return `${short ? day.slice(0, 3) : day}, ${formatShortDate(date)}`;
}

/** The tab title's size: one line, the same on all four tabs. */
export function tabTitleSize(width: number): number {
  return width < 360 ? 22 : 26;
}

/** The room the title has on a window this wide: the content width less the gap and the three cups (214 at 390, 184 at 360, 144 at 320). */
export function tabTitleRoom(width: number): number {
  return Math.min(width, MAX_CONTENT_WIDTH) - 2 * SPACING.xl - SPACING.md - (3 * HEADER_CUP + 2 * CUP_GAP);
}

/** A line whose last two words never part: the space between them made a no-break space. */
function keepLastTwo(line: string): string {
  return line.replace(/ (\S+)$/, '\u00A0$1');
}

let coachPreloaded = false;

/**
 * On the web each route's code is its own file, fetched on the first visit, so the first tap on the
 * Coach cup showed a blank page while the coach's code arrived, and the first visit to a tab faded
 * the last one out, showed a blank page for about 250 ms and then faded the tab in. Once a tab has
 * settled (the browser is idle, or 1.5 s), the coach's code and the four tabs' are fetched ahead,
 * once a run, so the first frame after the tap is the coach, and a tab's cross-fade has a page to
 * fade to. Natively every route is already in the bundle.
 */
function preloadCoach(): () => void {
  if (Platform.OS !== 'web' || coachPreloaded || typeof window === 'undefined') return () => {};
  const run = () => {
    if (coachPreloaded) return;
    coachPreloaded = true;
    import('@/app/coach').catch(() => {
      // Offline or a failed fetch: the tap loads it as before.
      coachPreloaded = false;
    });
    // The tabs, so a first visit cross-fades into a drawn page; a failed fetch loads on the tap as before.
    import('@/app/(tabs)/index').catch(() => {});
    import('@/app/(tabs)/diary').catch(() => {});
    import('@/app/(tabs)/train').catch(() => {});
    import('@/app/(tabs)/progress').catch(() => {});
    // The two screens most opened from a tab (food search, from the + sheet and every meal's "+", and Water, from
    // Today's water row), so their first opening does not wait on the network for their code.
    import('@/app/food/search').catch(() => {});
    import('@/app/water').catch(() => {});
  };
  const idle = (window as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (idle) {
    const id = idle(run, { timeout: 1500 });
    return () => (window as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(id);
  }
  const t = setTimeout(run, 1500);
  return () => clearTimeout(t);
}

/**
 * The one header of the four tab screens, passed to `Screen` as its `header`, so it stays
 * put while the page scrolls and sits at the same place on every tab: an overline (the
 * date, the week, the range) over a one-line title on the left, and on the right always
 * the same three cups in the same order, Coach, Friends, then the profile tile (which opens
 * Profile, where the settings live). Anything that belongs to one screen (a share button,
 * day arrows, a range picker) goes in that screen's content, under this header.
 * `overlineShort`, when given, is used on a window under 360 px; `overlineTight`, when given, while text is
 * grown and the overline, measured as drawn, does not fit its line (Today's and the diary's 'Wed, Nov 25').
 * `titleSize`, when given, draws the title smaller than the tab's size (Today steps from 26 to 24 px to
 * keep a name, `todayTitle`); the line height stays 32 px at every width, so the header is 68 px on every
 * tab and starts 8 px down. With text grown through the phone's common steps the header keeps this shape:
 * the title steps down to stay on one line beside the cups (`todayTitle`, `tabTitleFit`, never drawn under
 * 22 px) and its line keeps its proportions; only very large text (`VERY_LARGE_TEXT`) stacks it.
 * The title is the screen's one level-1 heading.
 */
export function TabHeader({
  tab,
  overline,
  overlineShort,
  overlineTight,
  title,
  titleSize,
  titleTestID,
}: {
  tab: TabName;
  overline: string;
  overlineShort?: string;
  overlineTight?: string;
  title: string;
  titleSize?: number;
  titleTestID?: string;
}) {
  const { colors, spacing } = useTheme();
  const profile = useProfile();
  // Once per device, on the first arrival on a tab: where the coach went (./movedToast).
  useCoachMovedToast();
  useEffect(preloadCoach, []);
  const width = useWindowDimensions().width;
  // Very large text (150% and up, `VERY_LARGE_TEXT`): the stacked header below. Through the phone's common steps the
  // header keeps its shape with grown text.
  const large = useVeryLargeText();
  // Text grown at all (the app's or the phone's size, or a reader's own text spacing, WCAG 1.4.12): the overline wraps
  // at its words rather than lose its end to an ellipsis ("WEDNESDAY, NOV …"). At the designed size it is one line.
  const grown = useGrownText();
  const drawn = useDrawnFontSize();
  // A fixed title ("Food diary") steps down as drawn to keep one line beside the cups; Today chooses its own (`todayTitle`).
  const size = titleSize ?? (grown && !large ? tabTitleFit(title, tabTitleRoom(width), tabTitleSize(width), drawn) : tabTitleSize(width));
  // The line keeps the title's proportions as drawn: 32 px at the designed size, never shorter, and no taller than
  // the drawn title needs (a title stepped down does not keep a tall empty line).
  const lineHeight = grown ? Math.max(TITLE_LINE * (size / drawn(size)), (size * TITLE_LINE) / 26) : TITLE_LINE;
  const initial = ((profile.name ?? '').trim() || 'Me').slice(0, 1).toUpperCase();
  // The overline's short form while text is grown and the whole one, measured as drawn, is wider than its line.
  const [overlineW, setOverlineW] = useState(0);
  const measureKey = useMeasureKey();
  const measureOverline = grown && !!overlineTight;
  // Unseen, at its natural width as drawn (the overline's line beside the cups is `tabTitleRoom` wide in both layouts).
  const overlineProbe = measureOverline ? (
    <MeasureWidth key={measureKey} onWidth={setOverlineW}>
      <Text variant="overline">{overline}</Text>
    </MeasureWidth>
  ) : null;
  const overlineText = overlineShort && width < 360 ? overlineShort : measureOverline && !fitsRoom(overlineW, tabTitleRoom(width)) ? overlineTight : overline;
  const cups = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: CUP_GAP }}>
      <CoachEntry testID={`${tab}-coach-open`} size={HEADER_CUP} hitSlop={HEADER_SLOP} />
      <FriendsEntry testID={`${tab}-friends`} size={HEADER_CUP} hitSlop={HEADER_SLOP} />
      <PressableScale
        testID={`${tab}-profile`}
        onPress={() => router.push('/profile')}
        // The initial it shows first (label in name), then where it leads.
        accessibilityLabel={`${initial}, profile and settings`}
        hitSlop={HEADER_SLOP}
        // Neutral, as Friends is: the card surface with its 1 px line. Only the Coach cup is accented.
        style={{ width: HEADER_CUP, height: HEADER_CUP, ...cupFor(HEADER_CUP), backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="h3">{initial}</Text>
      </PressableScale>
    </View>
  );
  // One line by its choice of words and size (todayTitle), never by clipping: under a reader's own text
  // spacing (wider letters and words) it wraps rather than lose its end.
  const heading = (
    <Text
      variant="h1"
      testID={titleTestID}
      accessibilityRole="header"
      {...({ 'aria-level': 1 } as object)}
      style={{ fontSize: size, lineHeight, letterSpacing: -size * 0.025 }}>
      {title}
    </Text>
  );
  if (large) {
    // Very large text (150% and up): the overline shares its row with the three cups and the title has the whole width
    // under them, so a one-word title ("Progress" at 320 px) is never split and a greeting wraps at its words. The
    // overline wraps at its words too, its last two kept together ("TUESDAY," over "NOV 24").
    return (
      <View testID="tab-header" style={{ minHeight: 68, paddingVertical: spacing.sm, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          {overlineProbe}
          <Text variant="overline" style={{ flex: 1, minWidth: 0 }}>
            {keepLastTwo(overlineText)}
          </Text>
          {cups}
        </View>
        {heading}
      </View>
    );
  }
  return (
    <View testID="tab-header" style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 68, paddingVertical: spacing.sm }}>
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        {overlineProbe}
        <Text variant="overline" numberOfLines={grown ? undefined : 1}>
          {grown ? keepLastTwo(overlineText) : overlineText}
        </Text>
        {heading}
      </View>
      {cups}
    </View>
  );
}

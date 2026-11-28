/**
 * Profile's "Home screen widget" and "Water widget" rows (Android only; nothing on the web or an
 * iPhone). A tap asks the launcher to place that widget, and the launcher shows its own dialog. Where the launcher cannot place widgets for an app, the row
 * says so and how to add it from the home screen instead. The row says when the widget is already on
 * the home screen, read again whenever Profile comes back.
 *
 * On Android 12 and up a second row, "Widget colours", chooses between the HealthCal look and the
 * phone's own colours ("Match my phone"), in a sheet with the two choices; the choice is kept on this
 * device only (`colourChoice.ts`) and the placed widgets are drawn again at once.
 */
import { useIsFocused } from 'expo-router';
import { LayoutGrid, Palette } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { Group, IconTile, OptionRow } from '@/features/settings/components';
import { useTheme } from '@/theme';
import { ListRow, Sheet, toast } from '@/ui';

import { colourChoiceNow, loadColourChoice, onColourChoice, setColourChoice } from './colourChoice';
import type { WidgetColourChoice } from './colors';
import { WATER_WIDGET_NAME, WIDGET_NAME, type WidgetName } from './name';
import { pinTodayWidget, placedWidgets, widgetAvailable } from './pin';
import { systemColorsSupported } from './systemColors';
import { COLOURS_LOOK, COLOURS_LOOK_LINE, COLOURS_PHONE, COLOURS_PHONE_LINE, COLOURS_TITLE, ROW_HOW_TO_ADD, ROW_HOW_TO_ADD_SHORT, ROW_LINE, ROW_PLACED, ROW_TITLE, WATER_ROW_LINE, WATER_ROW_TITLE } from './words';

export function WidgetRow() {
  if (!widgetAvailable) return null;
  return (
    <>
      <PinRow widget={WIDGET_NAME} testID="profile-widget-add" title={ROW_TITLE} line={ROW_LINE} />
      <PinRow widget={WATER_WIDGET_NAME} testID="profile-widget-water-add" title={WATER_ROW_TITLE} line={WATER_ROW_LINE} />
      {systemColorsSupported ? <ColoursRow /> : null}
    </>
  );
}

function PinRow({ widget, testID, title, line }: { widget: WidgetName; testID: string; title: string; line: string }) {
  const { colors } = useTheme();
  const focused = useIsFocused();
  const [placed, setPlaced] = useState(0);
  const [cannotPin, setCannotPin] = useState(false);

  useEffect(() => {
    if (!focused) return;
    let live = true;
    const read = () => void placedWidgets(widget).then((n) => live && setPlaced(n));
    read();
    // Back from the launcher's dialog the app returns to the front: the widget may be there now.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') read();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [focused, widget]);

  const onPress = async () => {
    const result = await pinTodayWidget(widget);
    if (result === 'unsupported') {
      setCannotPin(true);
      toast(ROW_HOW_TO_ADD_SHORT);
    }
  };

  return (
    <ListRow
      testID={testID}
      title={title}
      subtitle={cannotPin ? ROW_HOW_TO_ADD : placed > 0 ? ROW_PLACED : line}
      left={
        <IconTile color={colors.water}>
          <LayoutGrid size={20} color={colors.water} />
        </IconTile>
      }
      onPress={() => void onPress()}
    />
  );
}

const CHOICE_WORDS: Record<WidgetColourChoice, string> = { look: COLOURS_LOOK, phone: COLOURS_PHONE };

function ColoursRow() {
  const { colors } = useTheme();
  const [choice, setChoice] = useState<WidgetColourChoice>(colourChoiceNow());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let live = true;
    void loadColourChoice().then((c) => live && setChoice(c));
    const off = onColourChoice(setChoice);
    return () => {
      live = false;
      off();
    };
  }, []);

  const pick = (c: WidgetColourChoice) => {
    void setColourChoice(c);
    setOpen(false);
  };

  return (
    <>
      <ListRow
        testID="profile-widget-colours"
        title={COLOURS_TITLE}
        value={CHOICE_WORDS[choice]}
        left={
          <IconTile color={colors.water}>
            <Palette size={20} color={colors.water} />
          </IconTile>
        }
        onPress={() => setOpen(true)}
      />
      <Sheet visible={open} onClose={() => setOpen(false)} title={COLOURS_TITLE}>
        <Group radiogroup>
          <OptionRow testID="profile-widget-colours-look" title={COLOURS_LOOK} subtitle={COLOURS_LOOK_LINE} selected={choice === 'look'} onPress={() => pick('look')} />
          <OptionRow testID="profile-widget-colours-phone" title={COLOURS_PHONE} subtitle={COLOURS_PHONE_LINE} selected={choice === 'phone'} onPress={() => pick('phone')} />
        </Group>
      </Sheet>
    </>
  );
}

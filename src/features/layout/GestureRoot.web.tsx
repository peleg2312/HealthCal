import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

/**
 * The web's root view: what react-native-gesture-handler's GestureHandlerRootView draws in a browser (a View, by
 * default `flex: 1`), without the library. Nothing in the app uses a gesture-handler gesture (sheets drag with a
 * PanResponder, the diary's day swipe with touch events), and on the web the library only adds a context, so
 * importing it put 270 kB of its code on the path to the first screen (the root layout's chunk) for nothing.
 */
export function GestureRoot({ style, children }: { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return <View style={style ?? { flex: 1 }}>{children}</View>;
}

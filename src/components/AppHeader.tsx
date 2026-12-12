import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme";

/** Height of the header content row, below the status bar inset. */
export const HEADER_ROW_HEIGHT = 56;

/** Total header height including the status bar inset. Use it as top padding for scroll content. */
export function useHeaderHeight(): number {
  const insets = useSafeAreaInsets();
  return insets.top + HEADER_ROW_HEIGHT;
}

interface AppHeaderProps {
  /** Scroll offset of the screen's ScrollView. Drives the background fade and collapsed title. */
  scrollY: SharedValue<number>;
  left?: React.ReactNode;
  right?: React.ReactNode;
  /** Small centred title that fades in once the large title has scrolled away. */
  title?: string;
}

/**
 * Edge-to-edge header that sits over the status bar. Transparent at the top of the screen;
 * as content scrolls it fades in a solid background (status bar included) and a hairline,
 * so scrolled content never collides with the status bar icons.
 */
export const AppHeader: React.FC<AppHeaderProps> = ({ scrollY, left, right, title }) => {
  const insets = useSafeAreaInsets();
  const { colors, fonts } = useTheme();

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, 28], [0, 1], Extrapolation.CLAMP),
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [34, 64], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(scrollY.get(), [34, 64], [6, 0], Extrapolation.CLAMP) }],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { height: insets.top + HEADER_ROW_HEIGHT, paddingTop: insets.top }]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
            borderBottomWidth: StyleSheet.hairlineWidth,
          },
          backdropStyle,
        ]}
      />
      <View style={styles.row} pointerEvents="box-none">
        <View style={[styles.side, styles.sideLeft]}>{left}</View>
        <View style={[styles.side, styles.sideRight]}>{right}</View>
      </View>
      {title ? (
        <Animated.View pointerEvents="none" style={[styles.titleWrap, { top: insets.top }, titleStyle]}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>
            {title}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  row: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    gap: 12,
  },
  side: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sideLeft: {
    flex: 1,
    flexShrink: 1,
  },
  sideRight: {
    flexShrink: 0,
    justifyContent: "flex-end",
  },
  titleWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    height: HEADER_ROW_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
  },
});

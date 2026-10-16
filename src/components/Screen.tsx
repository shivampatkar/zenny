import React from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme";
import { AppHeader, useHeaderHeight } from "./AppHeader";
import { useTabBarClearance } from "./AppTabBar";

interface ScreenProps {
  /** Large title shown at the top of the content; also fades into the header when scrolled. */
  title?: string;
  subtitle?: string;
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * Standard tab screen: scroll view + edge-to-edge animated header + room for the floating tab bar.
 */
export const Screen: React.FC<ScreenProps> = ({
  title,
  subtitle,
  headerLeft,
  headerRight,
  children,
  contentStyle,
}) => {
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarClearance = useTabBarClearance();
  const scrollY = useSharedValue(0);

  // Screens with header content (Home) start below the header row. Title-only screens start right
  // under the status bar: the header is transparent there, and it only takes over once scrolled.
  const hasHeaderContent = Boolean(headerLeft || headerRight);
  const topPadding = hasHeaderContent ? headerHeight + 8 : insets.top + 20;

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPadding, paddingBottom: tabBarClearance },
          contentStyle,
        ]}
      >
        {title ? (
          <View style={styles.titleBlock}>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>{title}</Text>
            {subtitle ? (
              <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        ) : null}
        {children}
      </Animated.ScrollView>
      <AppHeader scrollY={scrollY} left={headerLeft} right={headerRight} title={title} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    gap: 20,
  },
  titleBlock: {
    gap: 4,
  },
  title: {
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
});

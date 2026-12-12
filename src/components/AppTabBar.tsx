import React, { useEffect } from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { HandCoins, House, Inbox, Plus, TrendingUp, type LucideIcon } from "lucide-react-native";
import { useTheme } from "@/theme";
import { usePendingCount } from "@/features/capture/hooks";

export const TAB_BAR_HEIGHT = 64;
const TAB_BAR_SIDE_MARGIN = 16;
const SLOT_COUNT = 5;
const FAB_ROUTE = "add-placeholder";

const SPRING = { damping: 20, stiffness: 240, mass: 0.7 } as const;

const TAB_META: Record<string, { label: string; Icon: LucideIcon }> = {
  index: { label: "Home", Icon: House },
  inbox: { label: "Inbox", Icon: Inbox },
  insights: { label: "Insights", Icon: TrendingUp },
  udhaar: { label: "Udhaar", Icon: HandCoins },
};

function useBottomOffset(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, 12);
}

/** Bottom padding scroll content needs so nothing hides behind the floating tab bar. */
export function useTabBarClearance(): number {
  return TAB_BAR_HEIGHT + useBottomOffset() + 16;
}

interface TabItemProps {
  label: string;
  Icon: LucideIcon;
  focused: boolean;
  badge?: number;
  onPress: () => void;
  onLongPress: () => void;
}

const TabItem: React.FC<TabItemProps> = ({ label, Icon, focused, badge, onPress, onLongPress }) => {
  const { colors, fonts } = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(focused ? 1.1 : 1);

  useEffect(() => {
    const target = focused ? 1.1 : 1;
    scale.set(reduceMotion ? target : withSpring(target, SPRING));
  }, [focused, reduceMotion, scale]);

  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const color = focused ? colors.primary : colors.textSecondary;

  return (
    <Pressable
      style={styles.slot}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityLabel={badge && badge > 0 ? `${label}, ${badge} pending` : label}
      accessibilityState={{ selected: focused }}
    >
      <Animated.View style={iconStyle}>
        <Icon size={22} color={color} strokeWidth={focused ? 2.3 : 1.9} />
        {badge && badge > 0 ? (
          <View style={[styles.badgeWrap, { backgroundColor: colors.negative }]}>
            <Text style={[styles.badgeText, { fontFamily: fonts.bold }]}>
              {badge > 9 ? "9+" : badge}
            </Text>
          </View>
        ) : null}
      </Animated.View>
      <Text style={[styles.label, { color, fontFamily: focused ? fonts.bold : fonts.medium }]}>{label}</Text>
    </Pressable>
  );
};

const CenterFab: React.FC = () => {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const pressed = useSharedValue(0);

  const fabStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: 1 - pressed.get() * 0.1 },
      { rotate: `${pressed.get() * 90}deg` },
    ],
  }));

  return (
    <View style={styles.slot}>
      <Pressable
        onPressIn={() => pressed.set(reduceMotion ? 1 : withSpring(1, SPRING))}
        onPressOut={() => pressed.set(reduceMotion ? 0 : withSpring(0, SPRING))}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push("/add");
        }}
        accessibilityRole="button"
        accessibilityLabel="Add transaction"
        hitSlop={8}
      >
        <Animated.View
          style={[
            styles.fab,
            { backgroundColor: colors.primary, borderColor: colors.surface },
            fabStyle,
          ]}
        >
          <Plus size={26} color={colors.onPrimary} strokeWidth={2.6} />
        </Animated.View>
      </Pressable>
    </View>
  );
};

/**
 * Floating pill tab bar: Home · Inbox · [+] · Insights · Udhaar.
 * A selection pill slides between tabs on a spring (UI thread, transform only).
 */
export const AppTabBar: React.FC<BottomTabBarProps> = ({ state, navigation }) => {
  const { colors, isDark } = useTheme();
  const pendingCount = usePendingCount();
  const bottom = useBottomOffset();
  const reduceMotion = useReducedMotion();
  const slotWidth = useSharedValue(0);
  const pillX = useSharedValue(0);

  const activeRoute = state.routes[state.index]?.name;
  const showPill = activeRoute !== FAB_ROUTE;

  useEffect(() => {
    const target = state.index * slotWidth.get();
    pillX.set(reduceMotion ? target : withSpring(target, SPRING));
  }, [state.index, reduceMotion, slotWidth, pillX]);

  const onRowLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width / SLOT_COUNT;
    slotWidth.set(width);
    pillX.set(state.index * width); // place without animating on first layout
  };

  const pillStyle = useAnimatedStyle(() => ({
    width: slotWidth.get(),
    transform: [{ translateX: pillX.get() }],
  }));

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            shadowColor: "#000",
            shadowOpacity: isDark ? 0.5 : 0.12,
          },
        ]}
      >
        <View style={styles.row} onLayout={onRowLayout}>
          {showPill ? (
            <Animated.View pointerEvents="none" style={[styles.pillTrack, pillStyle]}>
              <View style={[styles.pill, { backgroundColor: colors.primary + "1A" }]} />
            </Animated.View>
          ) : null}

          {state.routes.map((route, index) => {
            if (route.name === FAB_ROUTE) {
              return <CenterFab key={route.key} />;
            }
            const meta = TAB_META[route.name];
            if (!meta) return null;
            const focused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                Haptics.selectionAsync();
                navigation.navigate(route.name, route.params);
              }
            };
            const onLongPress = () => navigation.emit({ type: "tabLongPress", target: route.key });

            return (
              <TabItem
                key={route.key}
                label={meta.label}
                Icon={meta.Icon}
                focused={focused}
                badge={route.name === "inbox" ? pendingCount : undefined}
                onPress={onPress}
                onLongPress={onLongPress}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: TAB_BAR_SIDE_MARGIN,
    right: TAB_BAR_SIDE_MARGIN,
  },
  bar: {
    height: TAB_BAR_HEIGHT,
    borderRadius: 32,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 10,
  },
  row: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  slot: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  label: {
    fontSize: 10.5,
  },
  pillTrack: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    width: 60,
    height: 48,
    borderRadius: 24,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 4,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -22,
  },
  badgeWrap: {
    position: "absolute",
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
  },
});

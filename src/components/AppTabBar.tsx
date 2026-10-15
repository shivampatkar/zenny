import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { Home, Inbox, Plus, TrendingUp, HandCoins } from "lucide-react-native";

export interface AppTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  navigation: {
    emit: (event: { type: string; target: string; canPreventDefault?: boolean }) => { defaultPrevented: boolean };
    navigate: (name: string) => void;
  };
  descriptors?: any;
  insets?: any;
}

export const AppTabBar: React.FC<AppTabBarProps> = ({ state, navigation }) => {
  const insets = useSafeAreaInsets();
  const { colors, fonts } = useTheme() as any;

  // The 5 symmetric destinations
  const tabs = [
    { name: "index", label: "Home", icon: Home },
    { name: "inbox", label: "Inbox", icon: Inbox },
    { name: "fab", label: "Add", isFab: true },
    { name: "insights", label: "Insights", icon: TrendingUp },
    { name: "udhaar", label: "Udhaar", icon: HandCoins },
  ];

  const handleFabPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/add");
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, Platform.OS === "ios" ? 16 : 8),
        },
      ]}
    >
      <View style={styles.container}>
        {tabs.map((tab) => {
          if (tab.isFab) {
            return (
              <View key="fab-slot" style={styles.fabSlot}>
                <TouchableOpacity
                  style={[
                    styles.fabButton,
                    {
                      backgroundColor: colors.primary,
                      borderColor: colors.background,
                      shadowColor: colors.primary,
                    },
                  ]}
                  onPress={handleFabPress}
                  activeOpacity={0.85}
                  accessibilityLabel="Add new expense or transaction"
                  accessibilityRole="button"
                >
                  <Plus size={26} color={colors.onPrimary} strokeWidth={2.75} />
                </TouchableOpacity>
              </View>
            );
          }

          const targetRouteIndex = state.routes.findIndex(
            (r: { name: string; key: string }) => r.name === tab.name
          );
          const isFocused = state.index === targetRouteIndex;
          const Icon = tab.icon!;

          const onPress = () => {
            Haptics.selectionAsync();
            const event = navigation.emit({
              type: "tabPress",
              target: state.routes[targetRouteIndex]?.key || tab.name,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(tab.name);
            }
          };

          return (
            <TouchableOpacity
              key={tab.name}
              style={styles.tabItem}
              onPress={onPress}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
            >
              <View style={styles.iconContainer}>
                <Icon
                  size={20}
                  color={isFocused ? colors.primary : colors.textSecondary}
                  strokeWidth={isFocused ? 2.25 : 1.75}
                />
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused ? colors.primary : colors.textSecondary,
                    fontFamily: isFocused ? fonts?.semibold || "System" : fonts?.medium || "System",
                  },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
  },
  container: {
    flexDirection: "row",
    height: 56,
    alignItems: "center",
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
    gap: 4,
  },
  iconContainer: {
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: {
    fontSize: 10.5,
    lineHeight: 13,
  },
  fabSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  fabButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3.5,
    alignItems: "center",
    justifyContent: "center",
    top: -16,
    elevation: 6,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
});

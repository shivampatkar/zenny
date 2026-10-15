import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { Sparkles, ChevronLeft, Calendar, Bell, Settings } from "lucide-react-native";

export interface AppHeaderProps {
  variant?: "home" | "screen";
  title?: string;
  subtitle?: string;
  rightElement?: React.ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  pendingCount?: number;
  currentMonth?: string;
  onPressMonth?: () => void;
  onPressSettings?: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  variant = "home",
  title,
  subtitle,
  rightElement,
  showBack = false,
  onBack,
  pendingCount = 0,
  currentMonth = "Oct 2026",
  onPressMonth,
  onPressSettings,
}) => {
  const insets = useSafeAreaInsets();
  const { colors, fonts } = useTheme() as any;

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  const handleSettings = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (onPressSettings) {
      onPressSettings();
    }
  };

  const handleMonthPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (onPressMonth) {
      onPressMonth();
    }
  };

  if (variant === "home") {
    return (
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top + 8,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.homeRow}>
          {/* Brand Left */}
          <View style={styles.brandContainer}>
            <View
              style={[
                styles.monogramBadge,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <Sparkles size={18} color={colors.primary} />
            </View>
            <View>
              <Text
                style={[
                  styles.brandTitle,
                  { color: colors.text, fontFamily: fonts?.extrabold || "System" },
                ]}
              >
                zenny
              </Text>
              <TouchableOpacity
                style={styles.ledgerRow}
                activeOpacity={0.7}
                onPress={() => Haptics.selectionAsync()}
              >
                <Text
                  style={[
                    styles.ledgerText,
                    { color: colors.textSecondary, fontFamily: fonts?.medium || "System" },
                  ]}
                >
                  My Money ▾
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Actions Right */}
          <View style={styles.actionsRight}>
            {/* Month Selector Pill */}
            <TouchableOpacity
              style={[
                styles.monthPill,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleMonthPress}
              activeOpacity={0.7}
            >
              <Calendar size={13} color={colors.primary} />
              <Text
                style={[
                  styles.monthText,
                  { color: colors.text, fontFamily: fonts?.semibold || "System" },
                ]}
              >
                {currentMonth}
              </Text>
            </TouchableOpacity>

            {/* Pending count or alert badge if any */}
            {pendingCount > 0 && (
              <TouchableOpacity
                style={[
                  styles.inboxPill,
                  { backgroundColor: colors.surfaceElevated, borderColor: colors.primary },
                ]}
                onPress={() => router.push("/(tabs)/inbox")}
                activeOpacity={0.7}
              >
                <Bell size={13} color={colors.primary} />
                <Text
                  style={[
                    styles.inboxCount,
                    { color: colors.primary, fontFamily: fonts?.bold || "System" },
                  ]}
                >
                  {pendingCount}
                </Text>
              </TouchableOpacity>
            )}

            {/* Settings button */}
            <TouchableOpacity
              style={[
                styles.iconBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleSettings}
              activeOpacity={0.7}
              accessibilityLabel="Settings"
            >
              <Settings size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // Screen Variant
  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 8,
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.screenRow}>
        <View style={styles.screenLeft}>
          {showBack && (
            <TouchableOpacity
              style={[
                styles.backBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
              onPress={handleBack}
              activeOpacity={0.7}
            >
              <ChevronLeft size={20} color={colors.text} />
            </TouchableOpacity>
          )}

          <View style={styles.titleContainer}>
            <Text
              style={[
                styles.screenTitle,
                { color: colors.text, fontFamily: fonts?.bold || "System" },
              ]}
              numberOfLines={1}
            >
              {title}
            </Text>
            {subtitle && (
              <Text
                style={[
                  styles.screenSubtitle,
                  { color: colors.textSecondary, fontFamily: fonts?.medium || "System" },
                ]}
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            )}
          </View>
        </View>

        {rightElement && <View style={styles.screenRight}>{rightElement}</View>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  homeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  monogramBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    fontSize: 22,
    letterSpacing: -0.5,
    lineHeight: 24,
  },
  ledgerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  ledgerText: {
    fontSize: 11,
    lineHeight: 14,
  },
  actionsRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  monthPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  monthText: {
    fontSize: 12,
  },
  inboxPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  inboxCount: {
    fontSize: 11,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  screenRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 38,
  },
  screenLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  titleContainer: {
    flex: 1,
  },
  screenTitle: {
    fontSize: 19,
    lineHeight: 23,
  },
  screenSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  screenRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});

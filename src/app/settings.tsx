import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { useAccounts } from "@/features/accounts/hooks";
import {
  X,
  Moon,
  Sun,
  Smartphone,
  Check,
  Landmark,
  Shield,
  Info,
} from "lucide-react-native";

export default function SettingsScreen() {
  const { colors, fonts, themeMode, setThemeMode } = useTheme() as any;
  const { data: accounts = [] } = useAccounts();

  const handleSelectTheme = (mode: "dark" | "light" | "system") => {
    Haptics.selectionAsync();
    setThemeMode(mode);
  };

  const themeOptions = [
    {
      id: "dark",
      title: "Dark Forest",
      description: "Deep forest green (#0F2D23) & muted emerald",
      icon: Moon,
    },
    {
      id: "light",
      title: "Warm Ivory",
      description: "Editorial warm canvas (#FAF9F6) & dark ink",
      icon: Sun,
    },
    {
      id: "system",
      title: "System Preference",
      description: "Automatically match device appearance",
      icon: Smartphone,
    },
  ] as const;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.text, fontFamily: fonts?.bold || "System" }]}>
            Settings
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary, fontFamily: fonts?.medium || "System" }]}>
            Preferences & Appearance
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.closeBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <X size={20} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Section: Appearance */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
            APPEARANCE & THEME
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {themeOptions.map((opt, index) => {
              const isSelected = themeMode === opt.id;
              const Icon = opt.icon;
              const isLast = index === themeOptions.length - 1;

              return (
                <TouchableOpacity
                  key={opt.id}
                  style={[
                    styles.themeRow,
                    !isLast && { borderBottomColor: colors.border, borderBottomWidth: 1 },
                  ]}
                  onPress={() => handleSelectTheme(opt.id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                    <Icon size={18} color={isSelected ? colors.primary : colors.textSecondary} />
                  </View>

                  <View style={styles.themeInfo}>
                    <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts?.semibold || "System" }]}>
                      {opt.title}
                    </Text>
                    <Text style={[styles.themeDesc, { color: colors.textSecondary, fontFamily: fonts?.regular || "System" }]}>
                      {opt.description}
                    </Text>
                  </View>

                  {isSelected && (
                    <View style={[styles.checkCircle, { backgroundColor: colors.primary }]}>
                      <Check size={14} color={colors.onPrimary} strokeWidth={3} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Section: Accounts Summary */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
            CONNECTED ACCOUNTS
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.simpleRow}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                <Landmark size={18} color={colors.primary} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts?.semibold || "System" }]}>
                  {accounts.length} Active Accounts
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  {accounts.map((a) => a.name).join(", ")}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Section: Security */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
            SECURITY & PRIVACY
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.simpleRow}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                <Shield size={18} color={colors.primary} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts?.semibold || "System" }]}>
                  Local Device Privacy
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  Bank messages & notifications are kept strictly on this device
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Section: About */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
            ABOUT ZENNY
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.simpleRow}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                <Info size={18} color={colors.textSecondary} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts?.semibold || "System" }]}>
                  Zenny Finance
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  Version 1.0.0 • Editorial Fintech Edition
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 24,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 11,
    letterSpacing: 0.8,
  },
  cardGroup: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  themeRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  simpleRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  themeInfo: {
    flex: 1,
    gap: 2,
  },
  themeTitle: {
    fontSize: 15,
  },
  themeDesc: {
    fontSize: 12,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});

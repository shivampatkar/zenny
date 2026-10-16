import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { useAccounts } from "@/features/accounts/hooks";
import { useTransactions } from "@/features/transactions/hooks";
import { useAppLock } from "@/features/security/useAppLock";
import { DEFAULT_CATEGORIES } from "@/features/categories/data";
import { shareTransactionsCsv } from "@/features/export/csv";
import {
  Check,
  ChevronRight,
  Download,
  Fingerprint,
  Info,
  Landmark,
  Moon,
  Radio,
  Shield,
  Smartphone,
  Sun,
  X,
} from "lucide-react-native";

export default function SettingsScreen() {
  const { colors, fonts, themeMode, setThemeMode } = useTheme();
  const { data: accounts = [] } = useAccounts();
  const { data: transactions = [] } = useTransactions();
  const { isLockEnabled, setLockEnabled } = useAppLock();
  const [isExporting, setIsExporting] = useState(false);

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await shareTransactionsCsv(transactions, accounts, DEFAULT_CATEGORIES);
    } catch {
      Alert.alert("Export Failed", "Could not generate or share CSV export.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleSelectTheme = (mode: "dark" | "light" | "system") => {
    Haptics.selectionAsync();
    setThemeMode(mode);
  };

  const themeOptions = [
    {
      id: "dark",
      title: "Midnight",
      description: "Near-black canvas with a rich emerald accent",
      icon: Moon,
    },
    {
      id: "light",
      title: "Soft Light",
      description: "Clean off-white canvas with dark ink",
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
          <Text style={[styles.headerTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            Settings
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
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
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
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
                    <Icon size={18} color={isSelected ? colors.text : colors.textSecondary} />
                  </View>

                  <View style={styles.themeInfo}>
                    <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                      {opt.title}
                    </Text>
                    <Text style={[styles.themeDesc, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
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
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            CONNECTED ACCOUNTS
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.simpleRow}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                <Landmark size={18} color={colors.textSecondary} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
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
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            SECURITY & PRIVACY
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.simpleRow, { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                <Shield size={18} color={colors.textSecondary} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Local Device Privacy
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  Bank messages & notifications are kept strictly on this device
                </Text>
              </View>
            </View>

            <View style={styles.simpleRow}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                <Fingerprint size={18} color={isLockEnabled ? colors.primary : colors.textSecondary} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Biometric App Lock
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  Require fingerprint or face unlock when opening Zenny
                </Text>
              </View>
              <Switch
                value={isLockEnabled}
                onValueChange={(val) => {
                  Haptics.selectionAsync();
                  setLockEnabled(val);
                }}
                trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
                thumbColor={colors.onPrimary}
              />
            </View>
          </View>
        </View>

        {/* Section: Data & Export */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            DATA & BACKUP
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TouchableOpacity
              style={styles.simpleRow}
              onPress={handleExportCsv}
              activeOpacity={0.7}
              disabled={isExporting}
            >
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                {isExporting ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Download size={18} color={colors.primary} />
                )}
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Export Transactions (CSV)
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  Download or share all {transactions.length} transactions as an Excel-compatible CSV
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section: Auto-Capture & Diagnostics */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            AUTO-CAPTURE & DIAGNOSTICS
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push("/settings/capture-log" as any)}
              style={styles.simpleRow}
            >
              <View style={[styles.iconBox, { backgroundColor: colors.primary + "1A" }]}>
                <Radio size={18} color={colors.primary} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Capture Log & Diagnostics
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  View raw Kotak SMS, notifications & parser logs
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Section: About */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            ABOUT ZENNY
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.simpleRow}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                <Info size={18} color={colors.textSecondary} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Zenny Finance
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  Version 1.0.0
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

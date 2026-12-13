import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { useSession } from "@/features/auth/useSession";
import { useAccounts } from "@/features/accounts/hooks";
import { useTransactions } from "@/features/transactions/hooks";
import { useAppLock } from "@/features/security/useAppLock";
import { useCategories } from "@/features/categories/hooks";
import { shareTransactionsCsv } from "@/features/export/csv";
import { useUpiSettings } from "@/features/profile/useUpiSettings";
import { requestBudgetWalkthroughReplay } from "@/features/home/components/BudgetWalkthrough";
import {
  BookOpen,
  Check,
  ChevronRight,
  Download,
  Fingerprint,
  Landmark,
  MessageCircle,
  Moon,
  QrCode,
  Radio,
  Shield,
  Smartphone,
  Sun,
  X,
} from "lucide-react-native";

export default function SettingsScreen() {
  const { user, isConfigured, signOut } = useSession();
  const [authError, setAuthError] = React.useState("");
  const categoryList = useCategories();
  const { isDark, colors, fonts, themeMode, setThemeMode } = useTheme();
  const { data: accounts = [] } = useAccounts();
  const { data: transactions = [] } = useTransactions();
  const { isLockEnabled, setLockEnabled } = useAppLock();
  const {
    upiId,
    payeeName,
    autoPromptWhatsApp,
    setUpiId,
    setPayeeName,
    setAutoPromptWhatsApp,
  } = useUpiSettings();
  const [upiInput, setUpiInput] = useState(upiId);
  const [nameInput, setNameInput] = useState(payeeName);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportCsv = async () => {
    try {
      setIsExporting(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await shareTransactionsCsv(transactions, accounts, categoryList);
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
        {isConfigured && <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.simpleRow}>
            <View style={styles.themeInfo}>
              <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>{user ? "Cloud account" : "Device book"}</Text>
              <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>{user?.email ?? "Sign in to open your cloud books."}</Text>
              {authError ? <Text accessibilityRole="alert" style={{ color: colors.negative }}>{authError}</Text> : null}
            </View>
            <TouchableOpacity accessibilityRole="button" style={{ padding: 10 }} onPress={() => {
              if (!user) router.push("/(auth)/sign-in");
              else void signOut().catch(() => setAuthError("Couldn’t sign out. Try again."));
            }}><Text style={{ color: colors.primary }}>{user ? "Sign out" : "Sign in"}</Text></TouchableOpacity>
          </View>
        </View>}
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

        {/* Section: UPI & Payments */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            PAYMENTS & REMINDERS
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {/* UPI ID input row */}
            <View style={[styles.inputRow, { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
              <View style={[styles.iconBox, { backgroundColor: colors.positive + "1C" }]}>
                <QrCode size={18} color={colors.positive} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Receiving UPI ID
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  Embedded in WhatsApp reminders & dynamic QR codes
                </Text>
                <TextInput
                  value={upiInput}
                  onChangeText={(val) => {
                    setUpiInput(val);
                    setUpiId(val);
                  }}
                  placeholder="e.g. yourname@okhdfcbank"
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.textInputStyle,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                      color: colors.text,
                      fontFamily: fonts.medium,
                    },
                  ]}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            {/* Payee Name input row */}
            <View style={[styles.inputRow, { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                <Landmark size={18} color={colors.textSecondary} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Payee Display Name
                </Text>
                <TextInput
                  value={nameInput}
                  onChangeText={(val) => {
                    setNameInput(val);
                    setPayeeName(val);
                  }}
                  placeholder="e.g. Shivam Patkar"
                  placeholderTextColor={colors.textSecondary}
                  style={[
                    styles.textInputStyle,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                      color: colors.text,
                      fontFamily: fonts.medium,
                    },
                  ]}
                  autoCorrect={false}
                />
              </View>
            </View>

            {/* Auto WhatsApp reminder toggle row */}
            <View style={styles.simpleRow}>
              <View style={[styles.iconBox, { backgroundColor: "rgba(37, 211, 102, 0.12)" }]}>
                <MessageCircle size={18} color="#25D366" />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Auto-Prompt on Udhaar
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  Automatically open WhatsApp when recording lent money
                </Text>
              </View>
              <Switch
                value={autoPromptWhatsApp}
                onValueChange={(val) => {
                  Haptics.selectionAsync();
                  setAutoPromptWhatsApp(val);
                }}
                trackColor={{ false: colors.surfaceElevated, true: "#25D366" }}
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

        {/* Section: Help & Practice */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            HELP & PRACTICE
          </Text>

          <View style={[styles.cardGroup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Replay budget walkthrough"
              activeOpacity={0.7}
              onPress={() => {
                Haptics.selectionAsync();
                requestBudgetWalkthroughReplay();
                router.back();
              }}
              style={styles.simpleRow}
            >
              <View style={[styles.iconBox, { backgroundColor: colors.primary + "1A" }]}>
                <BookOpen size={18} color={colors.primary} />
              </View>
              <View style={styles.themeInfo}>
                <Text style={[styles.themeTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Replay budget walkthrough
                </Text>
                <Text style={[styles.themeDesc, { color: colors.textSecondary }]}>
                  Step through the 4-part practice budget on Home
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
                <Image
                  source={
                    isDark
                      ? require("../../assets/branding/logo/symbol-dark.png")
                      : require("../../assets/branding/logo/symbol-light.png")
                  }
                  contentFit="contain"
                  style={{ width: 22, height: 22 }}
                  accessible={false}
                />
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
  inputRow: {
    flexDirection: "row",
    padding: 16,
    gap: 14,
  },
  textInputStyle: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 8,
    fontSize: 14,
  },
});

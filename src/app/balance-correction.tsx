import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme, fonts } from "@/theme";
import { useAccounts } from "@/features/accounts/hooks";
import { setAccountBalance } from "@/features/accounts/api";
import { createTransaction } from "@/features/transactions/api";
import { toPaise, formatMoney } from "@/lib/money";
import { showToast } from "@/components/Toast";
import { TRANSACTIONS_QUERY_KEY } from "@/features/transactions/hooks";
import {
  X,
  Check,
  Scale,
  Landmark,
  Wallet,
  AlertCircle,
} from "lucide-react-native";

export default function BalanceCorrectionScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const { data: accounts = [] } = useAccounts();

  const [selectedAccountId, setSelectedAccountId] = useState<string>(accounts[0]?.id || "");
  const [actualAmountInput, setActualAmountInput] = useState<string>("");

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0];
  const currentBalancePaise = selectedAccount?.balance ?? selectedAccount?.opening_balance ?? 0;

  const actualBalancePaise = actualAmountInput.trim() ? toPaise(actualAmountInput) : currentBalancePaise;
  const deltaPaise = actualBalancePaise - currentBalancePaise;

  const handleConfirm = async () => {
    if (!selectedAccount) return;
    if (isNaN(actualBalancePaise)) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    try {
      // 1. Set the exact balance
      await setAccountBalance(selectedAccount.id, actualBalancePaise);

      // 2. If there's a difference, log an adjustment transaction
      if (deltaPaise !== 0) {
        await createTransaction({
          account_id: selectedAccount.id,
          type: "adjustment",
          amount: Math.abs(deltaPaise),
          merchant: "Balance Correction",
          note: `Adjusted by ${deltaPaise > 0 ? "+" : "−"}${formatMoney(Math.abs(deltaPaise))}`,
        });
      }

      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: TRANSACTIONS_QUERY_KEY });

      showToast(`Updated ${selectedAccount.name} to ${formatMoney(actualBalancePaise)}`);
      router.back();
    } catch (error) {
      console.error("Balance correction failed", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View>
          <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>
            Correct Balance
          </Text>
          <Text style={[styles.subTitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            Reconcile with physical bank or wallet
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.closeBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <X size={18} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Account Selector */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            SELECT ACCOUNT
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.accountChips}
          >
            {accounts.map((acc) => {
              const isSelected = selectedAccount?.id === acc.id;
              const isBank = acc.type === "bank";

              return (
                <TouchableOpacity
                  key={acc.id}
                  style={[
                    styles.accountChip,
                    {
                      backgroundColor: isSelected ? colors.surfaceElevated : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedAccountId(acc.id);
                  }}
                  activeOpacity={0.7}
                >
                  {isBank ? (
                    <Landmark size={15} color={isSelected ? colors.primary : colors.textSecondary} />
                  ) : (
                    <Wallet size={15} color={isSelected ? colors.primary : colors.textSecondary} />
                  )}
                  <Text
                    style={[
                      styles.accountName,
                      {
                        color: isSelected ? colors.primary : colors.text,
                        fontFamily: isSelected ? fonts.bold : fonts.medium,
                      },
                    ]}
                  >
                    {acc.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Current vs Actual Comparison Card */}
        <View style={[styles.compareCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.currentCol}>
            <Text style={[styles.compareLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Current App Balance
            </Text>
            <Text style={[styles.currentValue, { color: colors.text, fontFamily: fonts.bold }]}>
              {formatMoney(currentBalancePaise)}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Actual Balance Input */}
          <View style={styles.inputCol}>
            <Text style={[styles.compareLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Actual Physical Balance (₹)
            </Text>
            <View style={[styles.inputBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              <Text style={[styles.inputCurrency, { color: colors.text, fontFamily: fonts.bold }]}>
                ₹
              </Text>
              <TextInput
                style={[styles.textInput, { color: colors.text, fontFamily: fonts.bold }]}
                placeholder={`${currentBalancePaise / 100}`}
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={actualAmountInput}
                onChangeText={setActualAmountInput}
              />
            </View>
          </View>
        </View>

        {/* Difference Summary Box */}
        {deltaPaise !== 0 ? (
          <View
            style={[
              styles.diffBanner,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: deltaPaise > 0 ? colors.positive : colors.negative,
              },
            ]}
          >
            <AlertCircle size={18} color={deltaPaise > 0 ? colors.positive : colors.negative} />
            <Text style={[styles.diffText, { color: colors.text, fontFamily: fonts.medium }]}>
              Difference of{" "}
              <Text style={{ color: deltaPaise > 0 ? colors.positive : colors.negative, fontFamily: fonts.bold }}>
                {deltaPaise > 0 ? "+" : "−"}{formatMoney(Math.abs(deltaPaise))}
              </Text>
              {"\n"}An adjustment entry will be created automatically.
            </Text>
          </View>
        ) : (
          <View style={[styles.diffBanner, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <Scale size={18} color={colors.textSecondary} />
            <Text style={[styles.diffText, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
              Balances match. No adjustment needed.
            </Text>
          </View>
        )}

        {/* Confirm Button */}
        <TouchableOpacity
          style={[
            styles.confirmBtn,
            {
              backgroundColor: colors.primary,
              shadowColor: colors.primary,
            },
          ]}
          onPress={handleConfirm}
          activeOpacity={0.85}
        >
          <Check size={20} color={colors.onPrimary} strokeWidth={2.6} />
          <Text style={[styles.confirmText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
            Set Balance to {formatMoney(actualBalancePaise)}
          </Text>
        </TouchableOpacity>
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
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 19,
  },
  subTitle: {
    fontSize: 12,
    marginTop: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 20,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 11,
    letterSpacing: 0.8,
  },
  accountChips: {
    gap: 8,
    paddingRight: 20,
  },
  accountChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    gap: 7,
  },
  accountName: {
    fontSize: 13,
  },
  compareCard: {
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    gap: 16,
  },
  currentCol: {
    gap: 4,
  },
  compareLabel: {
    fontSize: 12,
  },
  currentValue: {
    fontSize: 26,
    fontVariant: ["tabular-nums"],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  inputCol: {
    gap: 8,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 52,
    gap: 6,
  },
  inputCurrency: {
    fontSize: 22,
  },
  textInput: {
    flex: 1,
    fontSize: 22,
    fontVariant: ["tabular-nums"],
    padding: 0,
  },
  diffBanner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  diffText: {
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
  },
  confirmBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    borderRadius: 16,
    gap: 8,
    marginTop: 4,
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  confirmText: {
    fontSize: 15,
  },
});

import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { useTheme, fonts } from "@/theme";
import { useTransactions, useDeleteTransaction } from "@/features/transactions/hooks";
import { useCategories } from "@/features/categories/hooks";
import { CategoryIcon } from "@/features/categories/components/CategoryIcon";
import { useAccounts } from "@/features/accounts/hooks";
import { formatMoney } from "@/lib/money";
import { showToast } from "@/components/Toast";
import {
  X,
  Trash2,
  Calendar,
  Landmark,
  Wallet,
  Tag,
  CheckCircle2,
  Clock,
  FileText,
  ArrowLeftRight,
} from "lucide-react-native";

export default function TransactionDetailScreen() {
  const categoryList = useCategories();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: transactions = [] } = useTransactions();
  const { data: accounts = [] } = useAccounts();
  const deleteMutation = useDeleteTransaction();

  const transaction = transactions.find((t) => t.id === id);

  if (!transaction) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>
            Transaction Not Found
          </Text>
          <TouchableOpacity
            style={[styles.closeBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.back()}
          >
            <X size={18} color={colors.text} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const category = categoryList.find((c) => c.id === transaction.category_id) || {
    id: "unknown",
    name: "General",
    icon: "CircleDollarSign",
    color: colors.primary,
  };

  const account = accounts.find((a) => a.id === transaction.account_id);
  const toAccount = transaction.to_account_id
    ? accounts.find((a) => a.id === transaction.to_account_id)
    : undefined;
  const accountLabel = account ? (account.last4 ? `${account.name} ••${account.last4}` : account.name) : "Account";
  const toAccountLabel = toAccount ? (toAccount.last4 ? `${toAccount.name} ••${toAccount.last4}` : toAccount.name) : null;

  const isExpense = transaction.type === "expense";
  const isIncome = transaction.type === "income";
  const isTransfer = transaction.type === "transfer";
  const isPending = transaction.status === "pending";

  const amountColor = isIncome
    ? colors.positive
    : isTransfer
    ? colors.info
    : colors.text;

  const prefix = isIncome ? "+" : isExpense ? "−" : "";
  const sourceLabel = transaction.sources?.some((s) => s === "sms" || s === "app")
    ? "Auto-captured record"
    : "Manual record";

  const formattedDate = new Date(transaction.occurred_at).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const formattedTime = new Date(transaction.occurred_at).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(
      "Delete Transaction",
      "Are you sure you want to delete this transaction? The account balance will be restored.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteMutation.mutateAsync(transaction.id);
            showToast("Transaction deleted");
            router.back();
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View>
          <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>
            Transaction Details
          </Text>
          <Text style={[styles.subTitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            {sourceLabel}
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
        {/* Amount Hero Box */}
        <View style={[styles.amountHero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <CategoryIcon name={category.icon} color={category.color} size={56} iconSize={26} />
          <Text style={[styles.amountValue, { color: amountColor, fontFamily: fonts.extrabold }]}>
            {prefix}{formatMoney(transaction.amount)}
          </Text>
          <Text style={[styles.merchantName, { color: colors.text, fontFamily: fonts.semibold }]}>
            {transaction.merchant || category.name}
          </Text>
        </View>

        {/* Metadata Breakdown */}
        <View style={[styles.metaCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {/* Category or Transfer Type */}
          <View style={styles.metaRow}>
            <View style={styles.metaLeft}>
              {isTransfer ? (
                <ArrowLeftRight size={16} color={colors.textSecondary} />
              ) : (
                <Tag size={16} color={colors.textSecondary} />
              )}
              <Text style={[styles.metaLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                {isTransfer ? "Type" : "Category"}
              </Text>
            </View>
            <Text style={[styles.metaValue, { color: colors.text, fontFamily: fonts.semibold }]}>
              {isTransfer ? "Transfer" : category.name}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Account */}
          <View style={styles.metaRow}>
            <View style={styles.metaLeft}>
              {account?.type === "bank" ? (
                <Landmark size={16} color={colors.textSecondary} />
              ) : (
                <Wallet size={16} color={colors.textSecondary} />
              )}
              <Text style={[styles.metaLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                {isTransfer ? "From Account" : "Account"}
              </Text>
            </View>
            <Text style={[styles.metaValue, { color: colors.text, fontFamily: fonts.semibold }]}>
              {accountLabel}
            </Text>
          </View>

          {toAccountLabel ? (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.metaRow}>
                <View style={styles.metaLeft}>
                  <Landmark size={16} color={colors.textSecondary} />
                  <Text style={[styles.metaLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    To Account
                  </Text>
                </View>
                <Text style={[styles.metaValue, { color: colors.text, fontFamily: fonts.semibold }]}>
                  {toAccountLabel}
                </Text>
              </View>
            </>
          ) : null}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Date & Time */}
          <View style={styles.metaRow}>
            <View style={styles.metaLeft}>
              <Calendar size={16} color={colors.textSecondary} />
              <Text style={[styles.metaLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                Date & Time
              </Text>
            </View>
            <Text style={[styles.metaValue, { color: colors.text, fontFamily: fonts.semibold }]}>
              {formattedDate}, {formattedTime}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {/* Status */}
          <View style={styles.metaRow}>
            <View style={styles.metaLeft}>
              {isPending ? (
                <Clock size={16} color={colors.warning} />
              ) : (
                <CheckCircle2 size={16} color={colors.positive} />
              )}
              <Text style={[styles.metaLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                Status
              </Text>
            </View>
            <Text
              style={[
                styles.metaValue,
                { color: isPending ? colors.warning : colors.positive, fontFamily: fonts.semibold },
              ]}
            >
              {isPending ? "Pending" : "Confirmed"}
            </Text>
          </View>

          {transaction.note && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.metaRow}>
                <View style={styles.metaLeft}>
                  <FileText size={16} color={colors.textSecondary} />
                  <Text style={[styles.metaLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    Note
                  </Text>
                </View>
                <Text style={[styles.metaValue, { color: colors.text, fontFamily: fonts.medium }]}>
                  {transaction.note}
                </Text>
              </View>
            </>
          )}
        </View>

        {/* Delete Action Button */}
        <TouchableOpacity
          style={[styles.deleteButton, { borderColor: `${colors.negative}44` }]}
          onPress={handleDelete}
          activeOpacity={0.7}
        >
          <Trash2 size={16} color={colors.negative} />
          <Text style={[styles.deleteText, { color: colors.negative, fontFamily: fonts.semibold }]}>
            Delete Transaction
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
    gap: 16,
  },
  amountHero: {
    padding: 24,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    gap: 10,
  },
  amountValue: {
    fontSize: 36,
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
  },
  merchantName: {
    fontSize: 16,
  },
  metaCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  metaLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  metaLabel: {
    fontSize: 13,
  },
  metaValue: {
    fontSize: 13,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    marginTop: 8,
  },
  deleteText: {
    fontSize: 14,
  },
});

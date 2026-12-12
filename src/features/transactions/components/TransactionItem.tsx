import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { ArrowLeftRight, Clock } from "lucide-react-native";
import { useTheme, fonts } from "@/theme";
import { Transaction } from "../types";
import { useCategories } from "@/features/categories/hooks";
import { CategoryIcon } from "@/features/categories/components/CategoryIcon";
import { PressableScale } from "@/components/PressableScale";
import { formatMoney } from "@/lib/money";
import { formatRelativeDate } from "@/lib/dates";
import { useAccounts } from "@/features/accounts/hooks";

interface TransactionItemProps {
  transaction: Transaction;
}

export const TransactionItem: React.FC<TransactionItemProps> = ({ transaction }) => {
  const categoryList = useCategories();
  const { colors } = useTheme();
  const { data: accounts = [] } = useAccounts();

  const isTransfer = transaction.type === "transfer";
  const isExpense = transaction.type === "expense";
  const isIncome = transaction.type === "income";
  const isPending = transaction.status === "pending";

  const category = categoryList.find((c) => c.id === transaction.category_id) || {
    id: "unknown",
    name: isTransfer ? "Transfer" : isIncome ? "Income" : "General",
    icon: isTransfer ? "ArrowLeftRight" : "CircleDollarSign",
    color: isTransfer ? colors.info : colors.primary,
  };

  const fromAccount = accounts.find((a) => a.id === transaction.account_id);
  const toAccount = transaction.to_account_id
    ? accounts.find((a) => a.id === transaction.to_account_id)
    : undefined;

  const fromLabel = fromAccount
    ? fromAccount.last4
      ? `${fromAccount.name} ••${fromAccount.last4}`
      : fromAccount.name
    : "Account";
  const accountLabel =
    isTransfer && toAccount ? `${fromLabel} → ${toAccount.name}` : fromLabel;

  const amountColor = isIncome
    ? colors.positive
    : isTransfer
    ? colors.info
    : colors.text;

  const prefix = isIncome ? "+" : isExpense ? "−" : "";

  const dateLabel = formatRelativeDate(transaction.occurred_at);
  const timeLabel = new Date(transaction.occurred_at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const titleLabel =
    transaction.merchant ||
    (isTransfer ? "Account Transfer" : category.name);

  const formattedAmount = `${prefix}${formatMoney(transaction.amount)}`;

  const handlePress = () => {
    router.push({
      pathname: "/transaction/[id]",
      params: { id: transaction.id },
    });
  };

  const a11ySummary = [
    titleLabel,
    isPending ? "Pending" : null,
    isTransfer ? "Transfer" : isIncome ? "Income" : isExpense ? "Expense" : transaction.type,
    `${dateLabel}, ${timeLabel}`,
    formattedAmount,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <PressableScale
      haptic
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={a11ySummary}
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: isPending ? colors.warning + "55" : colors.border,
        },
      ]}
    >
      {/* Category / Transfer Icon */}
      {isTransfer ? (
        <View style={[styles.transferIconBox, { backgroundColor: colors.info + "1A" }]}>
          <ArrowLeftRight size={20} color={colors.info} />
        </View>
      ) : (
        <CategoryIcon
          name={category.icon}
          color={category.color}
          size={42}
          iconSize={20}
        />
      )}

      {/* Middle Text Info */}
      <View style={styles.midCol}>
        <View style={styles.titleRow}>
          <Text
            numberOfLines={1}
            style={[styles.merchantText, { color: colors.text, fontFamily: fonts.semibold }]}
          >
            {titleLabel}
          </Text>
          {isPending ? (
            <View style={[styles.statusBadge, { backgroundColor: colors.warning + "22" }]}>
              <Clock size={10} color={colors.warning} />
              <Text style={[styles.statusBadgeText, { color: colors.warning, fontFamily: fonts.bold }]}>
                Pending
              </Text>
            </View>
          ) : isTransfer ? (
            <View style={[styles.statusBadge, { backgroundColor: colors.info + "1E" }]}>
              <Text style={[styles.statusBadgeText, { color: colors.info, fontFamily: fonts.bold }]}>
                Transfer
              </Text>
            </View>
          ) : null}
        </View>

        <Text
          numberOfLines={2}
          style={[styles.subText, { color: colors.textSecondary, fontFamily: fonts.medium }]}
        >
          {accountLabel} · {dateLabel} · {timeLabel}
        </Text>
      </View>

      {/* Right Amount */}
      <View style={styles.amountCol}>
        <Text
          style={[
            styles.amountText,
            {
              color: amountColor,
              fontFamily: fonts.bold,
            },
          ]}
        >
          {formattedAmount}
        </Text>
        {transaction.note && transaction.note !== transaction.merchant ? (
          <Text
            numberOfLines={1}
            style={[styles.noteSnippet, { color: colors.textSecondary, fontFamily: fonts.regular }]}
          >
            {transaction.note}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  transferIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  midCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  merchantText: {
    fontSize: 14,
    lineHeight: 18,
    flexShrink: 1,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 10,
  },
  subText: {
    fontSize: 11,
  },
  amountCol: {
    alignItems: "flex-end",
    gap: 2,
    flexShrink: 0,
  },
  amountText: {
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  noteSnippet: {
    fontSize: 11,
    maxWidth: 96,
  },
});

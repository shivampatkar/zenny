import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useTheme, fonts } from "@/theme";
import { Transaction } from "../types";
import { useCategories } from "@/features/categories/hooks";
import { CategoryIcon } from "@/features/categories/components/CategoryIcon";
import { PressableScale } from "@/components/PressableScale";
import { formatMoney } from "@/lib/money";
import { useAccounts } from "@/features/accounts/hooks";

interface TransactionItemProps {
  transaction: Transaction;
}

export const TransactionItem: React.FC<TransactionItemProps> = ({ transaction }) => {
  const categoryList = useCategories();
  const { colors } = useTheme();
  const { data: accounts = [] } = useAccounts();

  const category = categoryList.find((c) => c.id === transaction.category_id) || {
    id: "unknown",
    name: "General",
    icon: "CircleDollarSign",
    color: colors.primary,
  };

  const account = accounts.find((a) => a.id === transaction.account_id);
  const accountLabel = account ? (account.last4 ? `${account.name} ••${account.last4}` : account.name) : "Account";

  const isExpense = transaction.type === "expense";
  const isIncome = transaction.type === "income";

  const amountColor = isIncome
    ? colors.positive
    : isExpense
    ? colors.text
    : colors.info;

  const prefix = isIncome ? "+" : isExpense ? "−" : "";

  const timeLabel = new Date(transaction.occurred_at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const handlePress = () => {
    router.push({
      pathname: "/transaction/[id]",
      params: { id: transaction.id },
    });
  };

  return (
    <PressableScale
      haptic
      onPress={handlePress}
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Category Icon */}
      <CategoryIcon
        name={category.icon}
        color={category.color}
        size={42}
        iconSize={20}
      />

      {/* Middle Text Info */}
      <View style={styles.midCol}>
        <Text
          numberOfLines={1}
          style={[styles.merchantText, { color: colors.text, fontFamily: fonts.semibold }]}
        >
          {transaction.merchant || category.name}
        </Text>
        <View style={styles.subRow}>
          <Text style={[styles.accountBadge, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            {accountLabel}
          </Text>
          <Text style={[styles.dot, { color: colors.textSecondary }]}>•</Text>
          <Text style={[styles.timeText, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
            {timeLabel}
          </Text>
        </View>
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
          {prefix}{formatMoney(transaction.amount)}
        </Text>
        {transaction.note && transaction.note !== transaction.merchant && (
          <Text
            numberOfLines={1}
            style={[styles.noteSnippet, { color: colors.textSecondary, fontFamily: fonts.regular }]}
          >
            {transaction.note}
          </Text>
        )}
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
  midCol: {
    flex: 1,
    gap: 3,
  },
  merchantText: {
    fontSize: 14,
    lineHeight: 18,
  },
  subRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  accountBadge: {
    fontSize: 11,
  },
  dot: {
    fontSize: 10,
  },
  timeText: {
    fontSize: 11,
  },
  amountCol: {
    alignItems: "flex-end",
    gap: 2,
  },
  amountText: {
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  noteSnippet: {
    fontSize: 11,
    maxWidth: 90,
  },
});

import React, { useMemo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useTheme, fonts } from "@/theme";
import { useTransactions } from "../hooks";
import { Transaction, DateGroupedTransactions } from "../types";
import { TransactionItem } from "./TransactionItem";
import { Skeleton } from "@/components/Skeleton";
import { EmptyState } from "@/components/EmptyState";
import { formatRelativeDate } from "@/lib/dates";
import { router } from "expo-router";
import { Receipt } from "lucide-react-native";

export const RecentTransactionsSection: React.FC = () => {
  const { colors } = useTheme();
  const { data: transactions = [], isLoading, isError, refetch } = useTransactions();

  // Group transactions by calendar day
  const grouped = useMemo<DateGroupedTransactions[]>(() => {
    const groups: Record<string, Transaction[]> = {};

    transactions.forEach((tx) => {
      const label = formatRelativeDate(tx.occurred_at);
      if (!groups[label]) {
        groups[label] = [];
      }
      groups[label].push(tx);
    });

    return Object.entries(groups).map(([dateLabel, items]) => ({
      dateLabel,
      dateKey: dateLabel,
      transactions: items,
    }));
  }, [transactions]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
          Recent Activity
        </Text>
        <View style={styles.skeletonList}>
          <Skeleton height={68} borderRadius={18} />
          <Skeleton height={68} borderRadius={18} />
          <Skeleton height={68} borderRadius={18} />
        </View>
      </View>
    );
  }

  if (isError) return <Pressable accessibilityRole="button" onPress={() => void refetch()}><Text style={{ color: colors.primary }}>Activity unavailable · Retry</Text></Pressable>;

  if (transactions.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
          Recent Activity
        </Text>
        <EmptyState
          Icon={Receipt}
          title="No transactions yet"
          body="Expenses and income recorded in this book will appear here."
        />
        <Pressable accessibilityRole="button" onPress={() => router.push("/add")} style={{ alignSelf: "center", padding: 14 }}><Text style={{ color: colors.primary, fontFamily: fonts.bold }}>Add your first expense</Text></Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
          Recent Activity
        </Text>
        <Text style={[styles.txCount, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
          {transactions.length} total
        </Text>
      </View>

      <View style={styles.list}>
        {grouped.map((group) => (
          <View key={group.dateKey} style={styles.dateGroup}>
            <Text style={[styles.dateHeader, { color: colors.textSecondary, fontFamily: fonts.bold }]}>
              {group.dateLabel.toUpperCase()}
            </Text>
            <View style={styles.txGroupList}>
              {group.transactions.map((tx) => (
                <TransactionItem key={tx.id} transaction={tx} />
              ))}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 16,
  },
  txCount: {
    fontSize: 12,
  },
  skeletonList: {
    gap: 10,
    marginTop: 6,
  },
  list: {
    gap: 16,
  },
  dateGroup: {
    gap: 8,
  },
  dateHeader: {
    fontSize: 11,
    letterSpacing: 0.8,
  },
  txGroupList: {
    gap: 8,
  },
});

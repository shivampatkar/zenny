import React, { useMemo } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useTheme, fonts } from "@/theme";
import { useTransactions } from "../hooks";
import { getRecentGroupedTransactions } from "../filters";
import { TransactionItem } from "./TransactionItem";
import { Skeleton } from "@/components/Skeleton";
import { EmptyState } from "@/components/EmptyState";
import { router } from "expo-router";
import { ChevronRight, Receipt } from "lucide-react-native";

export const RecentTransactionsSection: React.FC = () => {
  const { colors } = useTheme();
  const { data: transactions = [], isLoading, isError, refetch } = useTransactions();

  // Show the 5 newest entries for the active book, preserving day grouping
  const grouped = useMemo(
    () => getRecentGroupedTransactions(transactions, 5),
    [transactions]
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
          Recent activity
        </Text>
        <View style={styles.skeletonList}>
          <Skeleton height={68} borderRadius={18} />
          <Skeleton height={68} borderRadius={18} />
          <Skeleton height={68} borderRadius={18} />
        </View>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.container}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
          Recent activity
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Activity unavailable, Retry"
          onPress={() => void refetch()}
          style={[styles.errorCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.errorText, { color: colors.primary, fontFamily: fonts.semibold }]}>
            Activity unavailable · Retry
          </Text>
        </Pressable>
      </View>
    );
  }

  if (transactions.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
          Recent activity
        </Text>
        <EmptyState
          Icon={Receipt}
          title="No transactions yet"
          body="Expenses and income recorded in this book will appear here."
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/add")}
          style={styles.emptyCta}
        >
          <Text style={{ color: colors.primary, fontFamily: fonts.bold }}>Add your first expense</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
          Recent activity
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View all transactions"
          onPress={() => router.push("/transactions" as any)}
          hitSlop={8}
          style={styles.viewAllBtn}
        >
          <Text style={[styles.viewAllText, { color: colors.primary, fontFamily: fonts.bold }]}>
            View all
          </Text>
          <ChevronRight size={15} color={colors.primary} />
        </Pressable>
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
    fontSize: 20,
  },
  viewAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    minHeight: 44,
    paddingHorizontal: 6,
  },
  viewAllText: {
    fontSize: 13,
  },
  errorCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
  },
  errorText: {
    fontSize: 14,
  },
  emptyCta: {
    alignSelf: "center",
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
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

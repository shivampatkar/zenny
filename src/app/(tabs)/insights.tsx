import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ArrowDownLeft,
  ArrowUpRight,
  PieChart,
  Repeat,
  Sparkles,
  TrendingUp,
} from "lucide-react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/Screen";
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/EmptyState";
import { useTransactions } from "@/features/transactions/hooks";
import { useCategories } from "@/features/categories/hooks";
import { CategoryIcon } from "@/features/categories/components/CategoryIcon";
import {
  CategorySpend,
  computeCategoryBreakdown,
  computeMonthlyCashFlow,
  detectRecurringSubscriptions,
  RecurringSubscription,
} from "@/features/insights/analytics";
import { getMonthKey } from "@/features/reserves/spendable";
import { formatMoney } from "@/lib/money";

type PeriodFilter = "this_month" | "last_month" | "all_time";

const PERIOD_OPTIONS: { id: PeriodFilter; label: string }[] = [
  { id: "this_month", label: "This Month" },
  { id: "last_month", label: "Last Month" },
  { id: "all_time", label: "All Time" },
];

export default function InsightsScreen() {
  const categoryList = useCategories();
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: transactions = [], isLoading } = useTransactions();
  const [period, setPeriod] = useState<PeriodFilter>("this_month");

  // Determine month filter key
  const now = new Date();
  let targetMonthKey = getMonthKey(now);
  if (period === "last_month") {
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    targetMonthKey = getMonthKey(lastMonthDate);
  } else if (period === "all_time") {
    targetMonthKey = ""; // empty matches all
  }

  const cashFlow = computeMonthlyCashFlow(transactions, targetMonthKey);
  const categoryBreakdown = computeCategoryBreakdown(
    transactions,
    categoryList,
    targetMonthKey
  );
  const recurringSubscriptions = detectRecurringSubscriptions(transactions);
  const totalRecurringBurn = recurringSubscriptions.reduce(
    (sum, r) => sum + r.amount,
    0
  );

  const renderCategoryRow = ({ item }: { item: CategorySpend }) => {
    return (
      <View
        style={[
          styles.categoryRow,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <CategoryIcon
          name={item.category_name}
          color={item.category_color}
          size={38}
        />

        <View style={styles.categoryInfo}>
          <View style={styles.categoryTitleRow}>
            <Text
              style={[styles.categoryName, { color: colors.text, fontFamily: fonts.bold }]}
            >
              {item.category_name}
            </Text>
            <Text
              style={[
                styles.categoryAmount,
                { color: colors.text, fontFamily: fonts.bold, fontVariant: ["tabular-nums"] },
              ]}
            >
              {formatMoney(item.total_spent)}
            </Text>
          </View>

          <View style={styles.progressRow}>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.min(100, item.percentage)}%`, backgroundColor: item.category_color },
                ]}
              />
            </View>
            <Text
              style={[
                styles.categoryPct,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {item.percentage}%
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderRecurringCard = ({ item }: { item: RecurringSubscription }) => {
    return (
      <View
        style={[
          styles.recurringCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.recurringLeft}>
          <View style={[styles.recurringIconBox, { backgroundColor: `${item.color}20` }]}>
            <Repeat size={18} color={item.color} />
          </View>
          <View>
            <Text style={[styles.recurringName, { color: colors.text, fontFamily: fonts.bold }]}>
              {item.name}
            </Text>
            <Text style={[styles.recurringSub, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              {item.frequency} Subscription
            </Text>
          </View>
        </View>

        <Text
          style={[
            styles.recurringAmount,
            { color: colors.text, fontFamily: fonts.bold, fontVariant: ["tabular-nums"] },
          ]}
        >
          {formatMoney(item.amount)}/mo
        </Text>
      </View>
    );
  };

  return (
    <Screen
      title="Insights"
      subtitle="Spending patterns, monthly cash flow, and recurring bills"
      contentStyle={styles.content}
    >
      <SegmentedControl
        options={PERIOD_OPTIONS}
        value={period}
        onChange={setPeriod}
      />

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <>
          {/* Cash Flow Summary Card */}
          <View
            style={[
              styles.cashFlowCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.cashFlowTop}>
              <View>
                <Text
                  style={[
                    styles.cashFlowSub,
                    { color: colors.textSecondary, fontFamily: fonts.medium },
                  ]}
                >
                  Net Saved
                </Text>
                <Text
                  style={[
                    styles.cashFlowNet,
                    {
                      color:
                        cashFlow.net_savings >= 0
                          ? colors.positive
                          : colors.negative,
                      fontFamily: fonts.extrabold,
                      fontVariant: ["tabular-nums"],
                    },
                  ]}
                >
                  {cashFlow.net_savings === 0
                    ? "₹0"
                    : `${cashFlow.net_savings > 0 ? "+" : "−"}${formatMoney(Math.abs(cashFlow.net_savings))}`}
                </Text>
              </View>

              <View
                style={[
                  styles.rateBadge,
                  {
                    backgroundColor:
                      cashFlow.savings_rate_pct >= 20
                        ? "rgba(34, 197, 139, 0.12)"
                        : cashFlow.savings_rate_pct > 0
                        ? "rgba(245, 158, 11, 0.12)"
                        : "rgba(248, 113, 113, 0.12)",
                  },
                ]}
              >
                <Sparkles
                  size={14}
                  color={
                    cashFlow.savings_rate_pct >= 20
                      ? colors.positive
                      : cashFlow.savings_rate_pct > 0
                      ? colors.warning
                      : colors.negative
                  }
                />
                <Text
                  style={[
                    styles.rateBadgeText,
                    {
                      color:
                        cashFlow.savings_rate_pct >= 20
                          ? colors.positive
                          : cashFlow.savings_rate_pct > 0
                          ? colors.warning
                          : colors.negative,
                      fontFamily: fonts.bold,
                    },
                  ]}
                >
                  {cashFlow.savings_rate_pct}% Saved
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.dualFlowRow}>
              <View style={styles.flowCol}>
                <View style={styles.flowLabelRow}>
                  <ArrowDownLeft size={14} color={colors.positive} />
                  <Text
                    style={[
                      styles.flowLabel,
                      { color: colors.textSecondary, fontFamily: fonts.medium },
                    ]}
                  >
                    Money In
                  </Text>
                </View>
                <Text
                  style={[
                    styles.flowAmount,
                    { color: colors.positive, fontFamily: fonts.bold, fontVariant: ["tabular-nums"] },
                  ]}
                >
                  {formatMoney(cashFlow.total_income)}
                </Text>
              </View>

              <View
                style={[styles.verticalDivider, { backgroundColor: colors.border }]}
              />

              <View style={styles.flowCol}>
                <View style={styles.flowLabelRow}>
                  <ArrowUpRight size={14} color={colors.negative} />
                  <Text
                    style={[
                      styles.flowLabel,
                      { color: colors.textSecondary, fontFamily: fonts.medium },
                    ]}
                  >
                    Money Out
                  </Text>
                </View>
                <Text
                  style={[
                    styles.flowAmount,
                    { color: colors.negative, fontFamily: fonts.bold, fontVariant: ["tabular-nums"] },
                  ]}
                >
                  {formatMoney(cashFlow.total_expenses)}
                </Text>
              </View>
            </View>
          </View>

          {/* Section: Category Breakdown */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderLeft}>
              <PieChart size={18} color={colors.primary} />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text, fontFamily: fonts.bold },
                ]}
              >
                Where Your Money Went
              </Text>
            </View>
          </View>

          {categoryBreakdown.length === 0 ? (
            <EmptyState
              Icon={TrendingUp}
              title="No spending recorded"
              body="Expenses logged in this period will show visual category allocations and trends here."
            />
          ) : (
            <>
              {/* Stacked Proportional Bar */}
              <View
                style={[
                  styles.stackedBar,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                {categoryBreakdown.map((item) => (
                  <View
                    key={item.category_id}
                    style={{
                      height: "100%",
                      width: `${item.percentage}%`,
                      backgroundColor: item.category_color,
                    }}
                  />
                ))}
              </View>

              <FlatList
                data={categoryBreakdown}
                keyExtractor={(item) => item.category_id}
                renderItem={renderCategoryRow}
                scrollEnabled={false}
                contentContainerStyle={{ gap: 10 }}
              />
            </>
          )}

          {/* Section: Recurring Subscriptions */}
          {recurringSubscriptions.length > 0 ? (
            <>
              <View style={[styles.sectionHeader, { marginTop: 14 }]}>
                <View style={styles.sectionHeaderLeft}>
                  <Repeat size={18} color={colors.primary} />
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: colors.text, fontFamily: fonts.bold },
                    ]}
                  >
                    Recurring Subscriptions ({recurringSubscriptions.length})
                  </Text>
                </View>
                <Text
                  style={[
                    styles.recurringBurnText,
                    { color: colors.textSecondary, fontFamily: fonts.bold },
                  ]}
                >
                  {formatMoney(totalRecurringBurn)}/mo
                </Text>
              </View>

              <FlatList
                data={recurringSubscriptions}
                keyExtractor={(item) => item.id}
                renderItem={renderRecurringCard}
                scrollEnabled={false}
                contentContainerStyle={{ gap: 10, paddingBottom: insets.bottom + 80 }}
              />
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: "center",
    justifyContent: "center",
  },

  cashFlowCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  cashFlowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cashFlowSub: {
    fontSize: 12,
  },
  cashFlowNet: {
    fontSize: 32,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  rateBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  rateBadgeText: {
    fontSize: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  dualFlowRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  flowCol: {
    flex: 1,
    gap: 4,
  },
  flowLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  flowLabel: {
    fontSize: 11,
  },
  flowAmount: {
    fontSize: 18,
  },
  verticalDivider: {
    width: StyleSheet.hairlineWidth,
    height: 36,
    marginHorizontal: 16,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
  },
  recurringBurnText: {
    fontSize: 12,
  },

  stackedBar: {
    height: 10,
    borderRadius: 5,
    flexDirection: "row",
    overflow: "hidden",
  },

  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  categoryInfo: {
    flex: 1,
    gap: 6,
  },
  categoryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  categoryName: {
    fontSize: 14,
  },
  categoryAmount: {
    fontSize: 14,
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  categoryPct: {
    fontSize: 11,
    width: 32,
    textAlign: "right",
  },

  recurringCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  recurringLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  recurringIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  recurringName: {
    fontSize: 14,
  },
  recurringSub: {
    fontSize: 11,
    marginTop: 2,
  },
  recurringAmount: {
    fontSize: 14,
  },
});

import React, { useMemo, useState } from "react";
import {
  AccessibilityInfo,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { BarChart } from "react-native-gifted-charts";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  PieChart,
  Repeat,
  TrendingUp,
} from "lucide-react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/Screen";
import { EmptyState } from "@/components/EmptyState";
import { PressableScale } from "@/components/PressableScale";
import { Skeleton } from "@/components/Skeleton";
import { useTransactions } from "@/features/transactions/hooks";
import { TransactionItem } from "@/features/transactions/components/TransactionItem";
import { formatMonthKeyLabel, shiftMonthKey } from "@/features/transactions/filters";
import { useCategories } from "@/features/categories/hooks";
import { CategoryIcon } from "@/features/categories/components/CategoryIcon";
import { useLedgerStore } from "@/features/ledgers/store";
import {
  CategorySpend,
  computeCategoryBreakdown,
  computeWeeklyActivity,
  detectRecurringSubscriptions,
  getLocalDateKey,
  getWeekStartMonday,
  shiftWeekStart,
} from "@/features/insights/analytics";
import { getMonthKey } from "@/features/reserves/spendable";
import { formatMoney } from "@/lib/money";

export default function InsightsScreen() {
  const categoryList = useCategories();
  const { colors, fonts } = useTheme();
  const { scope, ledgers } = useLedgerStore();
  const activeLedger = ledgers.find((l) => l.id === scope.ledgerId) ?? ledgers[0];
  const { data: transactions = [], isLoading, isError, refetch } = useTransactions();

  // Section 1 state: Spending by category (local calendar month)
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getMonthKey());

  // Section 2 state: Weekly activity (Monday through Sunday)
  const [weekStart, setWeekStart] = useState<Date>(() => getWeekStartMonday());
  const [pickedDayKey, setPickedDayKey] = useState<string>(() => getLocalDateKey(new Date()));
  const [chartContainerWidth, setChartContainerWidth] = useState<number>(300);

  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(transactions, categoryList, selectedMonth),
    [transactions, categoryList, selectedMonth]
  );

  const monthTotalPaise = useMemo(
    () => categoryBreakdown.reduce((sum, item) => sum + item.total_spent, 0),
    [categoryBreakdown]
  );

  const weekly = useMemo(
    () => computeWeeklyActivity(transactions, weekStart),
    [transactions, weekStart]
  );

  const selectedDay =
    weekly.days.find((d) => d.dateKey === pickedDayKey) ?? weekly.days[0];

  const recurringSubscriptions = useMemo(
    () => detectRecurringSubscriptions(transactions),
    [transactions]
  );
  const totalRecurringBurn = recurringSubscriptions.reduce((sum, r) => sum + r.amount, 0);

  const handleSelectDay = (dateKey: string, label: string, totalPaise: number) => {
    Haptics.selectionAsync();
    setPickedDayKey(dateKey);
    AccessibilityInfo.announceForAccessibility(`${label}, ${formatMoney(totalPaise)} spent`);
  };

  const handleShiftWeek = (deltaWeeks: number) => {
    Haptics.selectionAsync();
    const nextStart = shiftWeekStart(weekStart, deltaWeeks);
    setWeekStart(nextStart);
    const todayKey = getLocalDateKey(new Date());
    const nextSummary = computeWeeklyActivity(transactions, nextStart);
    const hasToday = nextSummary.days.some((d) => d.dateKey === todayKey);
    setPickedDayKey(hasToday ? todayKey : nextSummary.days[0].dateKey);
  };

  const openCategoryHistory = (item: CategorySpend) => {
    router.push({
      pathname: "/transactions" as any,
      params: {
        month: selectedMonth,
        categoryId: item.category_id,
        type: "expense",
        status: "confirmed",
      },
    });
  };

  const onChartLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setChartContainerWidth(w);
  };

  // Compute responsive bar width and spacing for 7 bars inside chartContainerWidth
  const usableWidth = Math.max(240, chartContainerWidth - 32);
  const sidePad = 8;
  const barWidth = Math.max(18, Math.min(28, Math.floor((usableWidth - sidePad * 2 - 6 * 10) / 7)));
  const barSpacing = Math.max(8, Math.floor((usableWidth - sidePad * 2 - barWidth * 7) / 6));

  const maxDayRupees = Math.max(
    100,
    ...weekly.days.map((d) => Math.ceil(d.totalPaise / 100))
  );

  const barData = weekly.days.map((day) => {
    const isSelected = day.dateKey === selectedDay.dateKey;
    return {
      value: Math.round(day.totalPaise / 100),
      label: day.dayShort,
      frontColor: isSelected ? colors.primary : colors.primary + "55",
      onPress: () => handleSelectDay(day.dateKey, day.fullDateLabel, day.totalPaise),
      topLabelComponent: () =>
        isSelected ? (
          <View
            style={[
              styles.selectionMarker,
              { backgroundColor: colors.primary },
            ]}
          />
        ) : null,
    };
  });

  return (
    <Screen
      title="Insights"
      subtitle={`${activeLedger?.name ?? "My money"} · Where did my money go?`}
      contentStyle={styles.content}
    >
      {isLoading ? (
        <View style={styles.loadingWrap}>
          <Skeleton height={160} borderRadius={20} />
          <Skeleton height={220} borderRadius={20} />
        </View>
      ) : isError ? (
        <View style={[styles.errorCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.errorTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            Insights unavailable
          </Text>
          <Text style={[styles.errorBody, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
            Couldn’t load spending data for this book.
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading insights"
            onPress={() => void refetch()}
            style={[styles.retryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={{ color: colors.onPrimary, fontFamily: fonts.bold }}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {/* FIRST: Spending by category */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleWrap}>
                <PieChart size={18} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                  Spending by category
                </Text>
              </View>

              <View
                style={[
                  styles.stepper,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous month"
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedMonth((m) => shiftMonthKey(m, -1));
                  }}
                  style={styles.stepBtn}
                >
                  <ChevronLeft size={16} color={colors.text} />
                </Pressable>
                <Text style={[styles.stepLabel, { color: colors.text, fontFamily: fonts.semibold }]}>
                  {formatMonthKeyLabel(selectedMonth)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next month"
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedMonth((m) => shiftMonthKey(m, 1));
                  }}
                  style={styles.stepBtn}
                >
                  <ChevronRight size={16} color={colors.text} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.monthTotalRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.monthTotalLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                Total spent in {formatMonthKeyLabel(selectedMonth)}
              </Text>
              <Text
                style={[
                  styles.monthTotalValue,
                  { color: colors.text, fontFamily: fonts.extrabold, fontVariant: ["tabular-nums"] },
                ]}
              >
                {formatMoney(monthTotalPaise)}
              </Text>
            </View>

            {categoryBreakdown.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <EmptyState
                  Icon={TrendingUp}
                  title={`No spending in ${formatMonthKeyLabel(selectedMonth)}`}
                  body="Confirmed expenses in this month will appear ranked by category here."
                />
              </View>
            ) : (
              <View style={styles.categoryList}>
                {categoryBreakdown.map((item) => (
                  <PressableScale
                    key={item.category_id}
                    haptic
                    onPress={() => openCategoryHistory(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.category_name}, ${formatMoney(item.total_spent)}, ${item.percentage}% of monthly spending. Tap to view expenses`}
                    style={[
                      styles.categoryRow,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <CategoryIcon
                      name={item.category_icon}
                      color={item.category_color}
                      size={38}
                      iconSize={18}
                    />
                    <View style={styles.categoryInfo}>
                      <View style={styles.categoryTitleRow}>
                        <Text
                          numberOfLines={1}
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
                        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}>
                          <View
                            style={[
                              styles.progressFill,
                              {
                                width: `${Math.min(100, Math.max(2, item.percentage))}%`,
                                backgroundColor: item.category_color,
                              },
                            ]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.categoryPct,
                            { color: colors.textSecondary, fontFamily: fonts.semibold },
                          ]}
                        >
                          {item.percentage}%
                        </Text>
                      </View>
                    </View>
                  </PressableScale>
                ))}
              </View>
            )}
          </View>

          {/* SECOND: Weekly activity */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleWrap}>
                <BarChart3 size={18} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                  Weekly activity
                </Text>
              </View>

              <View
                style={[
                  styles.stepper,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous week"
                  onPress={() => handleShiftWeek(-1)}
                  style={styles.stepBtn}
                >
                  <ChevronLeft size={16} color={colors.text} />
                </Pressable>
                <Text style={[styles.stepLabel, { color: colors.text, fontFamily: fonts.semibold }]}>
                  {weekly.rangeLabel}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next week"
                  onPress={() => handleShiftWeek(1)}
                  style={styles.stepBtn}
                >
                  <ChevronRight size={16} color={colors.text} />
                </Pressable>
              </View>
            </View>

            <View
              onLayout={onChartLayout}
              style={[styles.weeklyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={styles.weeklyTopRow}>
                <Text style={[styles.weeklyRangeCaption, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  {weekly.rangeLabel}
                </Text>
                <Text
                  style={[
                    styles.weeklyTotalText,
                    { color: colors.text, fontFamily: fonts.extrabold, fontVariant: ["tabular-nums"] },
                  ]}
                >
                  {formatMoney(weekly.weekTotalPaise)}
                </Text>
              </View>

              <View style={styles.chartWrap}>
                <BarChart
                  data={barData}
                  width={usableWidth}
                  height={140}
                  barWidth={barWidth}
                  spacing={barSpacing}
                  initialSpacing={sidePad}
                  endSpacing={sidePad}
                  yAxisLabelWidth={0}
                  noOfSections={3}
                  maxValue={maxDayRupees}
                  roundedTop
                  hideYAxisText
                  yAxisThickness={0}
                  xAxisThickness={1}
                  xAxisColor={colors.border}
                  rulesColor={colors.border}
                  rulesType="dashed"
                  hideAxesAndRules={false}
                  xAxisLabelTextStyle={{
                    color: colors.textSecondary,
                    fontSize: 11,
                    fontFamily: fonts.medium,
                  }}
                  isAnimated={false}
                  disableScroll
                />
              </View>

              {/* Accessible 7-day selector row (ensures zero-spend days & screen readers are always selectable) */}
              <View style={styles.dayButtonsRow}>
                {weekly.days.map((day) => {
                  const isSelected = day.dateKey === selectedDay.dateKey;
                  return (
                    <Pressable
                      key={day.dateKey}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${day.fullDateLabel}, ${formatMoney(day.totalPaise)} spent`}
                      onPress={() => handleSelectDay(day.dateKey, day.fullDateLabel, day.totalPaise)}
                      style={[
                        styles.dayBtn,
                        {
                          backgroundColor: isSelected ? colors.primary + "1C" : colors.surfaceElevated,
                          borderColor: isSelected ? colors.primary : "transparent",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayBtnLabel,
                          {
                            color: isSelected ? colors.primary : colors.textSecondary,
                            fontFamily: isSelected ? fonts.bold : fonts.medium,
                          },
                        ]}
                      >
                        {day.dayShort}
                      </Text>
                      <Text
                        style={[
                          styles.dayBtnNum,
                          {
                            color: isSelected ? colors.primary : colors.text,
                            fontFamily: isSelected ? fonts.bold : fonts.semibold,
                          },
                        ]}
                      >
                        {day.dayNumber}
                      </Text>
                      {isSelected ? (
                        <View style={[styles.daySelectedUnderline, { backgroundColor: colors.primary }]} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {/* Selected Day Breakdown */}
              <View style={[styles.selectedDayBox, { borderTopColor: colors.border }]}>
                <View style={styles.selectedDayHeader}>
                  <Text style={[styles.selectedDayTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                    {selectedDay.fullDateLabel}
                  </Text>
                  <Text
                    style={[
                      styles.selectedDayTotal,
                      { color: colors.text, fontFamily: fonts.bold, fontVariant: ["tabular-nums"] },
                    ]}
                  >
                    {formatMoney(selectedDay.totalPaise)} spent
                  </Text>
                </View>

                {selectedDay.transactions.length === 0 ? (
                  <Text style={[styles.dayEmptyText, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                    No confirmed expenses on this day.
                  </Text>
                ) : (
                  <View style={styles.dayTxList}>
                    {selectedDay.transactions.map((tx) => (
                      <TransactionItem key={tx.id} transaction={tx} />
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Recurring Subscriptions */}
          {recurringSubscriptions.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleWrap}>
                  <Repeat size={18} color={colors.primary} />
                  <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                    Recurring ({recurringSubscriptions.length})
                  </Text>
                </View>
                <Text
                  style={[
                    styles.recurringTotal,
                    { color: colors.textSecondary, fontFamily: fonts.bold, fontVariant: ["tabular-nums"] },
                  ]}
                >
                  {formatMoney(totalRecurringBurn)}/mo
                </Text>
              </View>

              <View style={styles.categoryList}>
                {recurringSubscriptions.map((item) => (
                  <View
                    key={item.id}
                    style={[styles.recurringCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <View style={styles.recurringLeft}>
                      <View style={[styles.recurringIconBox, { backgroundColor: colors.primary + "18" }]}>
                        <Repeat size={16} color={colors.primary} />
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
                ))}
              </View>
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 22,
  },
  loadingWrap: {
    gap: 14,
  },
  errorCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 8,
    alignItems: "flex-start",
  },
  errorTitle: {
    fontSize: 17,
  },
  errorBody: {
    fontSize: 13,
  },
  retryBtn: {
    marginTop: 6,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  sectionTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 36,
    paddingHorizontal: 2,
  },
  stepBtn: {
    minWidth: 34,
    minHeight: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  stepLabel: {
    fontSize: 12,
    paddingHorizontal: 4,
  },
  monthTotalRow: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  monthTotalLabel: {
    fontSize: 13,
    flexShrink: 1,
  },
  monthTotalValue: {
    fontSize: 18,
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingBottom: 28,
  },
  categoryList: {
    gap: 10,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  categoryInfo: {
    flex: 1,
    gap: 6,
  },
  categoryTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  categoryName: {
    fontSize: 14,
    flexShrink: 1,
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
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },
  categoryPct: {
    fontSize: 11,
    minWidth: 32,
    textAlign: "right",
  },

  weeklyCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 14,
  },
  weeklyTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 8,
  },
  weeklyRangeCaption: {
    fontSize: 12,
  },
  weeklyTotalText: {
    fontSize: 20,
  },
  chartWrap: {
    alignItems: "center",
    paddingTop: 10,
    overflow: "hidden",
  },
  selectionMarker: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginBottom: 4,
  },
  dayButtonsRow: {
    flexDirection: "row",
    gap: 4,
  },
  dayBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
    gap: 1,
  },
  dayBtnLabel: {
    fontSize: 10,
  },
  dayBtnNum: {
    fontSize: 12,
  },
  daySelectedUnderline: {
    width: 14,
    height: 2.5,
    borderRadius: 2,
    marginTop: 2,
  },
  selectedDayBox: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    gap: 10,
  },
  selectedDayHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  selectedDayTitle: {
    fontSize: 14,
    flexShrink: 1,
  },
  selectedDayTotal: {
    fontSize: 14,
  },
  dayEmptyText: {
    fontSize: 13,
    paddingVertical: 6,
  },
  dayTxList: {
    gap: 8,
  },
  recurringTotal: {
    fontSize: 13,
  },
  recurringCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  recurringLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
  },
  recurringIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  recurringName: {
    fontSize: 14,
  },
  recurringSub: {
    fontSize: 12,
  },
  recurringAmount: {
    fontSize: 14,
  },
});

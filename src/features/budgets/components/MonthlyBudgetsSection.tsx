import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ChevronLeft, ChevronRight, Pencil, Plus, Target } from "lucide-react-native";
import { useTheme } from "@/theme";
import { useLedgerScope } from "@/features/ledgers/store";
import { useCategories } from "@/features/categories/hooks";
import { CategoryIcon } from "@/features/categories/components/CategoryIcon";
import { useTransactions } from "@/features/transactions/hooks";
import { formatMonthKeyLabel, shiftMonthKey } from "@/features/transactions/filters";
import { getMonthKey } from "@/features/reserves/spendable";
import { PressableScale } from "@/components/PressableScale";
import { Skeleton } from "@/components/Skeleton";
import { buildMonthlyBudgetProgress } from "../calculations";
import { useCategoryBudgets } from "../hooks";
import { BudgetProgress, CategoryBudget } from "../types";
import { SetBudgetModal } from "./SetBudgetModal";

export const MonthlyBudgetsSection: React.FC = () => {
  const { colors, fonts } = useTheme();
  const scope = useLedgerScope();
  const categories = useCategories();
  const { data: transactions = [], isLoading: txLoading } = useTransactions();

  const [selectedMonth, setSelectedMonth] = useState<string>(() => getMonthKey());
  const {
    data: budgets = [],
    isLoading: budgetsLoading,
    isError: budgetsError,
    refetch: refetchBudgets,
  } = useCategoryBudgets(selectedMonth);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingBudget, setEditingBudget] = useState<CategoryBudget | null>(null);

  const progressList = useMemo(
    () => buildMonthlyBudgetProgress(budgets, categories, transactions, scope.ledgerId),
    [budgets, categories, transactions, scope.ledgerId]
  );

  const isLoading = budgetsLoading || txLoading;

  const openCreateModal = () => {
    setEditingBudget(null);
    setModalVisible(true);
  };

  const openEditModal = (budget: CategoryBudget) => {
    setEditingBudget(budget);
    setModalVisible(true);
  };

  const openBudgetTransactions = (item: BudgetProgress) => {
    router.push({
      pathname: "/transactions" as any,
      params: {
        month: item.budget.month,
        categoryId: item.budget.category_id,
        type: "expense",
        status: "confirmed",
      },
    });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleCluster}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            Monthly budgets
          </Text>
          <View
            style={[
              styles.monthStepper,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous budget month"
              onPress={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
              hitSlop={6}
              style={styles.stepBtn}
            >
              <ChevronLeft size={14} color={colors.textSecondary} />
            </Pressable>
            <Text style={[styles.monthText, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
              {formatMonthKeyLabel(selectedMonth)}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next budget month"
              onPress={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
              hitSlop={6}
              style={styles.stepBtn}
            >
              <ChevronRight size={14} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        <PressableScale
          haptic
          onPress={openCreateModal}
          accessibilityRole="button"
          accessibilityLabel="Set a budget"
          style={[styles.setPill, { backgroundColor: colors.primary + "16" }]}
        >
          <Plus size={14} color={colors.primary} strokeWidth={2.5} />
          <Text style={[styles.setPillText, { color: colors.primary, fontFamily: fonts.bold }]}>
            Set a budget
          </Text>
        </PressableScale>
      </View>

      {/* Content */}
      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <Skeleton height={86} borderRadius={18} />
        </View>
      ) : budgetsError ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Monthly budgets unavailable, Retry"
          onPress={() => void refetchBudgets()}
          style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.retryText, { color: colors.primary, fontFamily: fonts.semibold }]}>
            Monthly budgets unavailable · Retry
          </Text>
        </Pressable>
      ) : progressList.length === 0 ? (
        <PressableScale
          haptic
          onPress={openCreateModal}
          accessibilityRole="button"
          accessibilityLabel={`Set a budget for ${formatMonthKeyLabel(selectedMonth)}`}
          style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={[styles.emptyIconBox, { backgroundColor: colors.primary + "14" }]}>
            <Target size={18} color={colors.primary} />
          </View>
          <View style={styles.emptyTextWrap}>
            <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
              No category budgets for {formatMonthKeyLabel(selectedMonth)}
            </Text>
            <Text style={[styles.emptyBody, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
              Tap Set a budget to track Food, Travel, or Shopping limits.
            </Text>
          </View>
        </PressableScale>
      ) : (
        <View style={styles.cardsList}>
          {progressList.map((item) => {
            const stateColor =
              item.state === "over"
                ? colors.negative
                : item.state === "approaching" || item.state === "at_limit"
                ? colors.warning
                : colors.primary;

            return (
              <View
                key={item.budget.id}
                style={[
                  styles.budgetCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor:
                      item.state === "over"
                        ? colors.negative + "55"
                        : item.state === "approaching" || item.state === "at_limit"
                        ? colors.warning + "55"
                        : colors.border,
                  },
                ]}
              >
                <View style={styles.cardTopRow}>
                  <PressableScale
                    haptic
                    onPress={() => openBudgetTransactions(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.headlineText}, ${item.detailText}. Tap to view expenses`}
                    containerStyle={styles.cardMainSlot}
                    style={styles.cardMainTap}
                  >
                    <CategoryIcon
                      name={item.category.icon}
                      color={item.category.color}
                      size={38}
                      iconSize={18}
                    />
                    <View style={styles.cardTextCol}>
                      <Text
                        style={[
                          styles.headlineText,
                          {
                            color: item.state === "over" ? colors.negative : colors.text,
                            fontFamily: fonts.bold,
                            fontVariant: ["tabular-nums"],
                          },
                        ]}
                      >
                        {item.headlineText}
                      </Text>
                      <Text
                        style={[
                          styles.detailText,
                          {
                            color: colors.textSecondary,
                            fontFamily: fonts.medium,
                            fontVariant: ["tabular-nums"],
                          },
                        ]}
                      >
                        {item.detailText}
                      </Text>
                    </View>
                  </PressableScale>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${item.category.name} budget`}
                    onPress={() => openEditModal(item.budget)}
                    hitSlop={6}
                    style={[styles.editBtn, { backgroundColor: colors.surfaceElevated }]}
                  >
                    <Pencil size={14} color={colors.textSecondary} />
                  </Pressable>
                </View>

                <Pressable onPress={() => openBudgetTransactions(item)} accessible={false}>
                  <View style={[styles.track, { backgroundColor: colors.surfaceElevated }]}>
                    <View
                      style={[
                        styles.fill,
                        {
                          width: `${item.barWidthPct}%`,
                          backgroundColor: stateColor,
                        },
                      ]}
                    />
                  </View>

                  {item.statusLabel ? (
                    <View style={styles.statusRow}>
                      <Text
                        style={[
                          styles.statusText,
                          { color: stateColor, fontFamily: fonts.bold },
                        ]}
                      >
                        {item.statusLabel}
                      </Text>
                      <Text
                        style={[
                          styles.tapHint,
                          { color: colors.textSecondary, fontFamily: fonts.regular },
                        ]}
                      >
                        Tap to view expenses
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      {modalVisible ? (
        <SetBudgetModal
          visible={modalVisible}
          initialMonth={selectedMonth}
          initialBudget={editingBudget}
          onClose={(savedMonth) => {
            setModalVisible(false);
            setEditingBudget(null);
            if (savedMonth && savedMonth !== selectedMonth) {
              setSelectedMonth(savedMonth);
            }
          }}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  titleCluster: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    flexShrink: 1,
  },
  sectionTitle: {
    fontSize: 20,
  },
  monthStepper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 2,
    minHeight: 30,
  },
  stepBtn: {
    minWidth: 28,
    minHeight: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  monthText: {
    fontSize: 11,
    paddingHorizontal: 2,
  },
  setPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: 999,
  },
  setPillText: {
    fontSize: 12,
  },
  skeletonWrap: {
    gap: 10,
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  emptyIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTextWrap: {
    flex: 1,
    gap: 2,
  },
  emptyTitle: {
    fontSize: 14,
  },
  emptyBody: {
    fontSize: 12,
    lineHeight: 17,
  },
  retryText: {
    fontSize: 14,
  },
  cardsList: {
    gap: 10,
  },
  budgetCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cardMainSlot: {
    flex: 1,
    minWidth: 0,
  },
  cardMainTap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headlineText: {
    fontSize: 14,
    lineHeight: 19,
  },
  detailText: {
    fontSize: 12,
  },
  editBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  track: {
    height: 7,
    borderRadius: 999,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  statusText: {
    fontSize: 11,
  },
  tapHint: {
    fontSize: 11,
  },
});

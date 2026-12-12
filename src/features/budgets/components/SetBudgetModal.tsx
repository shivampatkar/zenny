import React, { useMemo, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { AlertCircle, ChevronLeft, ChevronRight, Trash2, X } from "lucide-react-native";
import { useTheme } from "@/theme";
import { useCategories } from "@/features/categories/hooks";
import { CategoryIcon } from "@/features/categories/components/CategoryIcon";
import { formatMonthKeyLabel, shiftMonthKey } from "@/features/transactions/filters";
import { getMonthKey } from "@/features/reserves/spendable";
import { fromPaise, toPaise } from "@/lib/money";
import { showToast } from "@/components/Toast";
import {
  useCategoryBudgets,
  useDeleteCategoryBudget,
  useUpsertCategoryBudget,
} from "../hooks";
import { CategoryBudget } from "../types";

export interface SetBudgetModalProps {
  visible: boolean;
  initialMonth?: string;
  initialBudget?: CategoryBudget | null;
  onClose: (savedMonth?: string) => void;
}

export const SetBudgetModal: React.FC<SetBudgetModalProps> = ({
  visible,
  initialMonth,
  initialBudget,
  onClose,
}) => {
  const { colors, fonts } = useTheme();
  const categoryList = useCategories();
  const expenseCategories = useMemo(
    () => categoryList.filter((c) => c.type === "expense"),
    [categoryList]
  );

  const [month, setMonth] = useState<string>(
    () => initialBudget?.month ?? initialMonth ?? getMonthKey()
  );
  const [pickedCategoryId, setPickedCategoryId] = useState<string>(
    () => initialBudget?.category_id ?? ""
  );
  const categoryId = pickedCategoryId || expenseCategories[0]?.id || "";
  const [limitText, setLimitText] = useState<string>(() =>
    initialBudget ? String(fromPaise(initialBudget.limit_amount)) : ""
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: monthBudgets = [] } = useCategoryBudgets(month);
  const upsertMutation = useUpsertCategoryBudget();
  const deleteMutation = useDeleteCategoryBudget();

  // Keep matching existing budget for (categoryId, month) in sync for edits
  const existingForSelection = useMemo(
    () =>
      monthBudgets.find(
        (b) => b.category_id === categoryId && b.month === month
      ) ?? (initialBudget && initialBudget.category_id === categoryId && initialBudget.month === month ? initialBudget : undefined),
    [monthBudgets, categoryId, month, initialBudget]
  );

  const handleSelectCategory = (id: string) => {
    Haptics.selectionAsync();
    setPickedCategoryId(id);
    setErrorMsg(null);
    const match = monthBudgets.find((b) => b.category_id === id && b.month === month);
    if (match) {
      setLimitText(String(fromPaise(match.limit_amount)));
    }
  };

  const handleShiftMonth = (delta: number) => {
    Haptics.selectionAsync();
    setMonth((prev) => shiftMonthKey(prev, delta));
    setErrorMsg(null);
  };

  const handleSave = async () => {
    if (!categoryId) {
      const msg = "Choose an expense category.";
      setErrorMsg(msg);
      AccessibilityInfo.announceForAccessibility(msg);
      return;
    }

    const limitPaise = toPaise(limitText);
    if (!Number.isSafeInteger(limitPaise) || limitPaise <= 0) {
      const msg = "Enter a positive rupee limit.";
      setErrorMsg(msg);
      AccessibilityInfo.announceForAccessibility(msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    setErrorMsg(null);
    try {
      await upsertMutation.mutateAsync({
        category_id: categoryId,
        month,
        limit_amount: limitPaise,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const catName =
        expenseCategories.find((c) => c.id === categoryId)?.name ?? "Category";
      showToast(
        existingForSelection
          ? `Updated ${catName} budget for ${formatMonthKeyLabel(month)}`
          : `Set ${catName} budget for ${formatMonthKeyLabel(month)}`
      );
      onClose(month);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Couldn’t save budget. Please try again.";
      setErrorMsg(msg);
      AccessibilityInfo.announceForAccessibility(msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleDelete = async () => {
    if (!existingForSelection) return;
    setErrorMsg(null);
    try {
      await deleteMutation.mutateAsync(existingForSelection.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast("Budget limit removed");
      onClose(month);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Couldn’t remove budget. Please try again.";
      setErrorMsg(msg);
      AccessibilityInfo.announceForAccessibility(msg);
    }
  };

  const busy = upsertMutation.isPending || deleteMutation.isPending;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={() => onClose()}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.headerTextWrap}>
              <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>
                {existingForSelection ? "Edit monthly budget" : "Set a budget"}
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { color: colors.textSecondary, fontFamily: fonts.medium },
                ]}
              >
                Track category spending without moving reserves
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Close budget form"
              onPress={() => onClose()}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}
              activeOpacity={0.7}
            >
              <X size={18} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {errorMsg ? (
              <View
                accessibilityRole="alert"
                accessibilityLiveRegion="assertive"
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: colors.negative + "14",
                    borderColor: colors.negative + "44",
                  },
                ]}
              >
                <AlertCircle size={16} color={colors.negative} />
                <Text
                  style={[
                    styles.errorText,
                    { color: colors.negative, fontFamily: fonts.medium },
                  ]}
                >
                  {errorMsg}
                </Text>
              </View>
            ) : null}

            {/* Month Picker */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.label,
                  { color: colors.textSecondary, fontFamily: fonts.semibold },
                ]}
              >
                CALENDAR MONTH
              </Text>
              <View
                style={[
                  styles.monthRow,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous month"
                  onPress={() => handleShiftMonth(-1)}
                  style={styles.monthArrowBtn}
                >
                  <ChevronLeft size={18} color={colors.text} />
                </Pressable>
                <Text
                  style={[
                    styles.monthLabel,
                    { color: colors.text, fontFamily: fonts.bold },
                  ]}
                >
                  {formatMonthKeyLabel(month)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next month"
                  onPress={() => handleShiftMonth(1)}
                  style={styles.monthArrowBtn}
                >
                  <ChevronRight size={18} color={colors.text} />
                </Pressable>
              </View>
            </View>

            {/* Expense Category Picker */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.label,
                  { color: colors.textSecondary, fontFamily: fonts.semibold },
                ]}
              >
                EXPENSE CATEGORY
              </Text>
              {expenseCategories.length === 0 ? (
                <Text
                  style={[
                    styles.emptyCategories,
                    { color: colors.textSecondary, fontFamily: fonts.regular },
                  ]}
                >
                  No expense categories found in this book.
                </Text>
              ) : (
                <View style={styles.categoryGrid}>
                  {expenseCategories.map((cat) => {
                    const selected = cat.id === categoryId;
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => handleSelectCategory(cat.id)}
                        activeOpacity={0.75}
                        style={[
                          styles.categoryChip,
                          {
                            backgroundColor: selected
                              ? colors.primary + "16"
                              : colors.surfaceElevated,
                            borderColor: selected ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <CategoryIcon
                          name={cat.icon}
                          color={cat.color}
                          size={26}
                          iconSize={13}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.categoryChipText,
                            {
                              color: selected ? colors.primary : colors.text,
                              fontFamily: selected ? fonts.bold : fonts.medium,
                            },
                          ]}
                        >
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Rupee Limit */}
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.label,
                  { color: colors.textSecondary, fontFamily: fonts.semibold },
                ]}
              >
                MONTHLY LIMIT (₹)
              </Text>
              <View
                style={[
                  styles.amountBox,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rupeePrefix,
                    { color: colors.text, fontFamily: fonts.bold },
                  ]}
                >
                  ₹
                </Text>
                <TextInput
                  value={limitText}
                  onChangeText={(val) => {
                    setLimitText(val);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="5000"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="decimal-pad"
                  accessibilityLabel="Monthly limit in rupees"
                  style={[
                    styles.amountInput,
                    { color: colors.text, fontFamily: fonts.bold },
                  ]}
                />
              </View>
              {existingForSelection ? (
                <Text
                  style={[
                    styles.helperText,
                    { color: colors.textSecondary, fontFamily: fonts.regular },
                  ]}
                >
                  Saving updates the existing limit for this category and month.
                </Text>
              ) : null}
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            {existingForSelection ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Remove budget limit"
                onPress={handleDelete}
                disabled={busy}
                style={[
                  styles.deleteBtn,
                  { borderColor: colors.negative + "55" },
                ]}
              >
                <Trash2 size={17} color={colors.negative} />
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                existingForSelection ? "Update budget" : "Save budget"
              }
              disabled={busy || expenseCategories.length === 0}
              onPress={handleSave}
              style={[
                styles.saveBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: busy || expenseCategories.length === 0 ? 0.6 : 1,
                },
              ]}
              activeOpacity={0.85}
            >
              {busy ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Text
                  style={[
                    styles.saveBtnText,
                    { color: colors.onPrimary, fontFamily: fonts.bold },
                  ]}
                >
                  {existingForSelection ? "Update budget" : "Save budget"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "88%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
    paddingRight: 12,
  },
  title: {
    fontSize: 18,
  },
  subtitle: {
    fontSize: 12,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: 20,
    gap: 18,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontSize: 11,
    letterSpacing: 0.7,
  },
  monthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 6,
    minHeight: 46,
  },
  monthArrowBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  monthLabel: {
    fontSize: 15,
  },
  emptyCategories: {
    fontSize: 13,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 40,
  },
  categoryChipText: {
    fontSize: 12,
    maxWidth: 130,
  },
  amountBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    minHeight: 52,
    gap: 6,
  },
  rupeePrefix: {
    fontSize: 20,
  },
  amountInput: {
    flex: 1,
    fontSize: 20,
    fontVariant: ["tabular-nums"],
    paddingVertical: 8,
  },
  helperText: {
    fontSize: 12,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  deleteBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    fontSize: 15,
  },
});

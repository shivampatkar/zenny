import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  AccessibilityInfo,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { useTheme, fonts } from "@/theme";
import { useLedgerStore } from "@/features/ledgers/store";
import { AddAccountModal } from "@/features/accounts/components/AddAccountModal";
import { useAccounts } from "@/features/accounts/hooks";
import { useCategories } from "@/features/categories/hooks";
import { Category, CategoryType } from "@/features/categories/types";
import { CategoryIcon } from "@/features/categories/components/CategoryIcon";
import { CategoryPickerSheet } from "@/features/categories/components/CategoryPickerSheet";
import { toPaise, formatMoney } from "@/lib/money";
import { useCreateTransaction, useDeleteTransaction } from "@/features/transactions/hooks";
import { showToast } from "@/components/Toast";
import {
  X,
  Delete,
  Check,
  ChevronRight,
  Landmark,
  Wallet,
} from "lucide-react-native";

export default function QuickAddScreen() {
  const categoryList = useCategories();
  const { colors } = useTheme();
  const { data: accounts = [] } = useAccounts();
  const params = useLocalSearchParams<{ type?: string }>();
  const initialType: CategoryType | "transfer" =
    params.type === "income" || params.type === "transfer" ? params.type : "expense";

  // Transaction Form State
  const [txType, setTxType] = useState<CategoryType | "transfer">(initialType);
  const [rawAmount, setRawAmount] = useState<string>("0");
  const [pickedCategory, setSelectedCategory] = useState<Category>();
  const selectedCategory = pickedCategory ?? categoryList.find(c => c.type === txType);
  const { scope, ledgers } = useLedgerStore();
  const bookName = ledgers.find(l => l.id === scope.ledgerId)?.name;
  const [addingAccount, setAddingAccount] = useState(false);
  const [destination, setDestination] = useState<string>();
  const [saveError, setSaveError] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string | undefined>();
  const [pickedAccount, setSelectedAccountId] = useState<string>();
  const selectedAccountId = accounts.find(a => a.id === pickedAccount)?.id ?? accounts[0]?.id;
  const [note, setNote] = useState<string>("");

  const createTxMutation = useCreateTransaction();
  const deleteTxMutation = useDeleteTransaction();

  // Category sheet state
  const [categorySheetVisible, setCategorySheetVisible] = useState(false);

  // Available categories for current type
  const activeCategories = categoryList.filter((c) =>
    txType === "transfer" ? c.type === "expense" : c.type === txType
  );

  // Keypad handling
  const handleKeyPress = (val: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (val === ".") {
      if (!rawAmount.includes(".")) {
        setRawAmount((prev) => prev + ".");
      }
      return;
    }

    if (rawAmount === "0") {
      setRawAmount(val);
    } else {
      // Limit to 2 decimal places
      const parts = rawAmount.split(".");
      if (parts.length > 1 && parts[1].length >= 2) return;
      if (rawAmount.length >= 8) return; // realistic limit
      setRawAmount((prev) => prev + val);
    }
  };

  const handleDelete = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (rawAmount.length <= 1) {
      setRawAmount("0");
    } else {
      setRawAmount((prev) => prev.slice(0, -1));
    }
  };

  const handleTypeChange = (newType: CategoryType | "transfer") => {
    Haptics.selectionAsync();
    setTxType(newType);
    const newDefaults = categoryList.filter((c) =>
      newType === "transfer" ? c.type === "expense" : c.type === newType
    );
    if (newDefaults.length > 0) {
      setSelectedCategory(newDefaults[0]);
      setSelectedSubcategory(undefined);
    }
  };

  const handleSave = async () => {
    if (createTxMutation.isPending) return;
    setSaveError("");
    if (!selectedAccountId) {
      const msg = "Add an account to this book first.";
      setSaveError(msg);
      AccessibilityInfo.announceForAccessibility(msg);
      return;
    }
    const num = parseFloat(rawAmount);
    if (isNaN(num) || num <= 0) {
      const msg = "Enter an amount greater than ₹0.";
      setSaveError(msg);
      AccessibilityInfo.announceForAccessibility(msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }

    const amountPaise = toPaise(rawAmount);
    const isTransfer = txType === "transfer";
    const otherAccount = accounts.find(a => a.id === destination && a.id !== selectedAccountId) ?? accounts.find(a => a.id !== selectedAccountId);
    const toAccountId = isTransfer ? (otherAccount?.id || null) : null;

    try {
      const itemLabel = note.trim() || selectedCategory?.name || txType;
      const tx = await createTxMutation.mutateAsync({
        account_id: selectedAccountId,
        to_account_id: toAccountId,
        type: txType,
        amount: amountPaise,
        category_id: isTransfer ? null : selectedCategory?.id,
        merchant: itemLabel,
        note: note.trim() || (selectedSubcategory ? selectedSubcategory : undefined),
      });

      const displayAmount = formatMoney(amountPaise);
      const msg =
        txType === "expense"
          ? `Added −${displayAmount} for ${itemLabel}`
          : txType === "income"
          ? `Recorded +${displayAmount} · ${itemLabel}`
          : `Transferred ${displayAmount}`;

      showToast(msg + (scope.userId ? " · Synced" : " · Saved on device"), () => {
        deleteTxMutation.mutate(tx.id);
      });

      router.back();
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Couldn’t save. Check your connection and try again.";
      setSaveError(msg);
      AccessibilityInfo.announceForAccessibility(msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const amountPaise = toPaise(rawAmount);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.headerTitleWrap}>
          <Text style={[styles.headerTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            {txType === "expense" ? "Add Expense" : txType === "income" ? "Add Income" : "Record Transfer"}
          </Text>
          <View style={[styles.bookBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <Text style={[styles.headerSub, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Book: {bookName || "My money"}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={[styles.closeBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <X size={18} color={colors.text} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Segmented Type Toggle */}
        <View style={[styles.typeToggle, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <TouchableOpacity
            style={[
              styles.typeTab,
              txType === "expense" && { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => handleTypeChange("expense")}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.typeTabText,
                {
                  color: txType === "expense" ? colors.text : colors.textSecondary,
                  fontFamily: txType === "expense" ? fonts.bold : fonts.medium,
                },
              ]}
            >
              Expense
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeTab,
              txType === "income" && { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => handleTypeChange("income")}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.typeTabText,
                {
                  color: txType === "income" ? colors.positive : colors.textSecondary,
                  fontFamily: txType === "income" ? fonts.bold : fonts.medium,
                },
              ]}
            >
              Income
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeTab,
              txType === "transfer" && { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => handleTypeChange("transfer")}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.typeTabText,
                {
                  color: txType === "transfer" ? colors.info : colors.textSecondary,
                  fontFamily: txType === "transfer" ? fonts.bold : fonts.medium,
                },
              ]}
            >
              Transfer
            </Text>
          </TouchableOpacity>
        </View>

        {/* Massive Amount Display */}
        <View style={[styles.amountContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.amountLabel, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            ENTER AMOUNT
          </Text>
          <View style={styles.amountDisplayRow}>
            <Text
              style={[
                styles.currencySymbol,
                {
                  color:
                    txType === "expense"
                      ? colors.text
                      : txType === "income"
                      ? colors.positive
                      : colors.info,
                  fontFamily: fonts.extrabold,
                },
              ]}
            >
              {txType === "expense" ? "−₹" : txType === "income" ? "+₹" : "₹"}
            </Text>
            <Text
              style={[
                styles.amountValue,
                {
                  color: colors.text,
                  fontFamily: fonts.extrabold,
                },
              ]}
              numberOfLines={1}
            >
              {rawAmount}
            </Text>
          </View>
        </View>

        {/* Account Selector (From & To grouped together for transfers) */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            {txType === "transfer" ? "FROM & TO ACCOUNTS" : "ACCOUNT"}
          </Text>
          {txType === "transfer" ? (
            <View style={[styles.transferBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.transferSubLabel, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
                FROM
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.accountChipsScroll}
              >
                {accounts.map((acc) => {
                  const isSelected = selectedAccountId === acc.id;
                  const isBank = acc.type === "bank";
                  return (
                    <TouchableOpacity
                      key={acc.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.accountChip,
                        {
                          backgroundColor: isSelected ? colors.primary + "16" : colors.surfaceElevated,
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
                          styles.accountChipText,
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

              {accounts.length > 1 ? (
                <>
                  <Text style={[styles.transferSubLabel, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
                    TO
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.accountChipsScroll}
                  >
                    {accounts
                      .filter((a) => a.id !== selectedAccountId)
                      .map((a, i, choices) => {
                        const selected = choices.some((c) => c.id === destination)
                          ? destination === a.id
                          : i === 0;
                        return (
                          <TouchableOpacity
                            key={a.id}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            onPress={() => {
                              Haptics.selectionAsync();
                              setDestination(a.id);
                            }}
                            style={[
                              styles.accountChip,
                              {
                                backgroundColor: selected ? colors.primary + "16" : colors.surfaceElevated,
                                borderColor: selected ? colors.primary : colors.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.accountChipText,
                                {
                                  color: selected ? colors.primary : colors.text,
                                  fontFamily: selected ? fonts.bold : fonts.medium,
                                },
                              ]}
                            >
                              {a.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                  </ScrollView>
                </>
              ) : null}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.accountChipsScroll}
            >
              {accounts.map((acc) => {
                const isSelected = selectedAccountId === acc.id;
                const isBank = acc.type === "bank";

                return (
                  <TouchableOpacity
                    key={acc.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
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
                        styles.accountChipText,
                        {
                          color: isSelected ? colors.primary : colors.text,
                          fontFamily: isSelected ? fonts.bold : fonts.medium,
                        },
                      ]}
                    >
                      {acc.name}
                    </Text>
                    {acc.last4 && (
                      <Text style={[styles.accountLast4, { color: colors.textSecondary }]}>
                        ••{acc.last4}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {(!accounts.length || (txType === "transfer" && accounts.length < 2)) && (
          <TouchableOpacity
            accessibilityRole="button"
            style={{ paddingVertical: 12 }}
            onPress={() => setAddingAccount(true)}
          >
            <Text style={{ color: colors.primary, fontFamily: fonts.semibold }}>
              {accounts.length ? "Add a second account to transfer" : "Add your first account"}
            </Text>
          </TouchableOpacity>
        )}

        {txType !== "transfer" && <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
              CATEGORY
            </Text>
            <TouchableOpacity
              style={styles.moreCategoriesBtn}
              onPress={() => setCategorySheetVisible(true)}
              activeOpacity={0.7}
            >
              <Text style={[styles.moreCategoriesText, { color: colors.primary, fontFamily: fonts.semibold }]}>
                All Categories
              </Text>
              <ChevronRight size={14} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryChipsScroll}
          >
            {activeCategories.slice(0, 5).map((cat) => {
              const isSelected = selectedCategory?.id === cat.id;

              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    {
                      backgroundColor: isSelected ? colors.surfaceElevated : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedCategory(cat);
                    setSelectedSubcategory(undefined);
                  }}
                  activeOpacity={0.7}
                >
                  <CategoryIcon name={cat.icon} color={cat.color} size={28} iconSize={14} />
                  <Text
                    style={[
                      styles.categoryChipText,
                      {
                        color: isSelected ? colors.primary : colors.text,
                        fontFamily: isSelected ? fonts.bold : fonts.medium,
                      },
                    ]}
                  >
                    {isSelected && selectedSubcategory ? `${cat.name} • ${selectedSubcategory}` : cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>}

        {/* Optional Note / Merchant */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
            NOTE (OPTIONAL)
          </Text>
          <View style={[styles.noteContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TextInput
              style={[styles.noteInput, { color: colors.text, fontFamily: fonts.regular }]}
              placeholder="e.g. Swiggy lunch, Petrol, Chai with friends"
              placeholderTextColor={colors.textSecondary}
              value={note}
              onChangeText={setNote}
              maxLength={80}
            />
          </View>
        </View>

        {/* Custom 12-Button Keypad */}
        <View style={[styles.keypad, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.keypadRow}>
            {["1", "2", "3"].map((key) => (
              <TouchableOpacity
                key={key}
                style={[styles.keypadButton, { backgroundColor: colors.surfaceElevated }]}
                onPress={() => handleKeyPress(key)}
                activeOpacity={0.6}
              >
                <Text style={[styles.keypadNumber, { color: colors.text, fontFamily: fonts.bold }]}>
                  {key}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.keypadRow}>
            {["4", "5", "6"].map((key) => (
              <TouchableOpacity
                key={key}
                style={[styles.keypadButton, { backgroundColor: colors.surfaceElevated }]}
                onPress={() => handleKeyPress(key)}
                activeOpacity={0.6}
              >
                <Text style={[styles.keypadNumber, { color: colors.text, fontFamily: fonts.bold }]}>
                  {key}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.keypadRow}>
            {["7", "8", "9"].map((key) => (
              <TouchableOpacity
                key={key}
                style={[styles.keypadButton, { backgroundColor: colors.surfaceElevated }]}
                onPress={() => handleKeyPress(key)}
                activeOpacity={0.6}
              >
                <Text style={[styles.keypadNumber, { color: colors.text, fontFamily: fonts.bold }]}>
                  {key}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.keypadRow}>
            <TouchableOpacity
              style={[styles.keypadButton, { backgroundColor: colors.surfaceElevated }]}
              onPress={() => handleKeyPress(".")}
              activeOpacity={0.6}
            >
              <Text style={[styles.keypadNumber, { color: colors.text, fontFamily: fonts.bold }]}>
                .
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.keypadButton, { backgroundColor: colors.surfaceElevated }]}
              onPress={() => handleKeyPress("0")}
              activeOpacity={0.6}
            >
              <Text style={[styles.keypadNumber, { color: colors.text, fontFamily: fonts.bold }]}>
                0
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.keypadButton, { backgroundColor: colors.surfaceElevated }]}
              onPress={handleDelete}
              activeOpacity={0.6}
            >
              <Delete size={22} color={colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {saveError ? (
          <View
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            style={[styles.errorBanner, { backgroundColor: colors.negative + "14", borderColor: colors.negative + "44" }]}
          >
            <Text style={[styles.errorText, { color: colors.negative, fontFamily: fonts.medium }]}>
              {saveError}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Retry saving"
              onPress={handleSave}
              style={styles.errorRetryBtn}
            >
              <Text style={[styles.errorRetryText, { color: colors.negative, fontFamily: fonts.bold }]}>
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={createTxMutation.isPending ? "Saving transaction" : "Save " + formatMoney(amountPaise)}
          style={[
            styles.saveButton,
            {
              backgroundColor: colors.primary,
              shadowColor: colors.primary,
              opacity: createTxMutation.isPending || !selectedAccountId || (txType === "transfer" && accounts.length < 2) ? 0.6 : 1,
            },
          ]}
          disabled={createTxMutation.isPending || !selectedAccountId || (txType === "transfer" && accounts.length < 2)}
          onPress={handleSave}
          activeOpacity={0.85}
        >
          {createTxMutation.isPending ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <Check size={20} color={colors.onPrimary} strokeWidth={2.8} />
          )}
          <Text style={[styles.saveButtonText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
            {createTxMutation.isPending ? "Saving…" : "Save " + formatMoney(amountPaise)}
          </Text>
        </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>

      <AddAccountModal visible={addingAccount} onClose={() => setAddingAccount(false)} />
      {/* Full Category Picker Bottom Sheet */}
      <CategoryPickerSheet
        visible={categorySheetVisible}
        selectedCategoryId={selectedCategory?.id}
        initialType={txType === "transfer" ? "expense" : txType}
        onSelectCategory={(cat, sub) => {
          setSelectedCategory(cat);
          setSelectedSubcategory(sub);
        }}
        onClose={() => setCategorySheetVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flexOne: {
    flex: 1,
  },
  transferBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  transferSubLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorRetryBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    justifyContent: "center",
  },
  errorRetryText: {
    fontSize: 13,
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
  headerTitle: {
    fontSize: 20,
  },
  headerTitleWrap: {
    flex: 1,
    flexShrink: 1,
    paddingRight: 12,
    gap: 4,
  },
  bookBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  headerSub: {
    fontSize: 12,
  },
  errorText: {
    fontSize: 13,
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
    paddingVertical: 14,
    gap: 16,
    paddingBottom: 40,
  },
  typeToggle: {
    flexDirection: "row",
    padding: 3,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  typeTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "transparent",
  },
  typeTabText: {
    fontSize: 13,
  },
  amountContainer: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 6,
  },
  amountLabel: {
    fontSize: 11,
    letterSpacing: 0.8,
  },
  amountDisplayRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  currencySymbol: {
    fontSize: 32,
  },
  amountValue: {
    fontSize: 44,
    fontVariant: ["tabular-nums"],
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 11,
    letterSpacing: 0.8,
  },
  moreCategoriesBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  moreCategoriesText: {
    fontSize: 12,
  },
  categoryChipsScroll: {
    gap: 8,
    paddingRight: 20,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  categoryChipText: {
    fontSize: 12,
  },
  accountChipsScroll: {
    gap: 8,
    paddingRight: 20,
  },
  accountChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  accountChipText: {
    fontSize: 12,
  },
  accountLast4: {
    fontSize: 11,
  },
  noteContainer: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  noteInput: {
    fontSize: 13,
    padding: 0,
  },
  keypad: {
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
  },
  keypadRow: {
    flexDirection: "row",
    gap: 8,
  },
  keypadButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  keypadNumber: {
    fontSize: 20,
    fontVariant: ["tabular-nums"],
  },
  saveButton: {
    flexDirection: "row",
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    elevation: 4,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
  saveButtonText: {
    fontSize: 16,
  },
});

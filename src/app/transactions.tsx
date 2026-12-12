import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, Receipt, Search, X } from "lucide-react-native";
import { useTheme } from "@/theme";
import { useLedgerStore } from "@/features/ledgers/store";
import { useCategories } from "@/features/categories/hooks";
import { useTransactions } from "@/features/transactions/hooks";
import { TransactionType } from "@/features/transactions/types";
import {
  filterTransactions,
  FlatTransactionListItem,
  flattenGroupedTransactions,
  formatMonthKeyLabel,
  getAvailableTransactionMonths,
} from "@/features/transactions/filters";
import { TransactionItem } from "@/features/transactions/components/TransactionItem";
import { EmptyState } from "@/components/EmptyState";
import { Skeleton } from "@/components/Skeleton";

export default function TransactionsHistoryScreen() {
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    month?: string;
    categoryId?: string;
    type?: string;
    status?: string;
  }>();

  const { scope, ledgers } = useLedgerStore();
  const activeLedger = ledgers.find((l) => l.id === scope.ledgerId) ?? ledgers[0];
  const categoryList = useCategories();
  const { data: transactions = [], isLoading, isError, refetch } = useTransactions();

  const paramSignature = `${params.month ?? ""}|${params.categoryId ?? ""}|${params.type ?? ""}|${params.status ?? ""}`;
  const lastSignatureRef = useRef(paramSignature);

  const [search, setSearch] = useState("");
  const [selectedMonth, setSelectedMonth] = useState<string>(params.month || "all");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(params.categoryId || "all");
  const [selectedType, setSelectedType] = useState<TransactionType | "all">(
    (params.type as TransactionType) || "all"
  );
  const [selectedStatus, setSelectedStatus] = useState<"confirmed" | "pending" | "all">(
    (params.status as "confirmed" | "pending") || "all"
  );

  // Sync only when route search params change (not when navigating back from [id])
  useEffect(() => {
    if (lastSignatureRef.current === paramSignature) return;
    lastSignatureRef.current = paramSignature;
    setSelectedMonth(params.month || "all");
    setSelectedCategoryId(params.categoryId || "all");
    setSelectedType((params.type as TransactionType) || "all");
    setSelectedStatus((params.status as "confirmed" | "pending") || "all");
  }, [paramSignature, params.month, params.categoryId, params.type, params.status]);

  const availableMonths = useMemo(
    () => getAvailableTransactionMonths(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const filteredTransactions = useMemo(
    () =>
      filterTransactions(transactions, categoryList, {
        ledgerId: scope.ledgerId,
        search,
        month: selectedMonth,
        categoryId: selectedCategoryId,
        type: selectedType,
        status: selectedStatus,
      }),
    [transactions, categoryList, scope.ledgerId, search, selectedMonth, selectedCategoryId, selectedType, selectedStatus]
  );

  const flatItems = useMemo(
    () => flattenGroupedTransactions(filteredTransactions),
    [filteredTransactions]
  );

  const hasActiveFilters =
    search.trim().length > 0 ||
    selectedMonth !== "all" ||
    selectedCategoryId !== "all" ||
    selectedType !== "all" ||
    selectedStatus !== "all";

  const clearAllFilters = useCallback(() => {
    setSearch("");
    setSelectedMonth("all");
    setSelectedCategoryId("all");
    setSelectedType("all");
    setSelectedStatus("all");
    AccessibilityInfo.announceForAccessibility("All filters cleared");
  }, []);

  const announceFilter = useCallback((label: string) => {
    AccessibilityInfo.announceForAccessibility(label);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: FlatTransactionListItem }) => {
      if (item.kind === "header") {
        return (
          <Text style={[styles.dateHeader, { color: colors.textSecondary, fontFamily: fonts.bold }]}>
            {item.label.toUpperCase()}
          </Text>
        );
      }
      return (
        <View style={styles.itemWrap}>
          <TransactionItem transaction={item.transaction} />
        </View>
      );
    },
    [colors.textSecondary, fonts.bold]
  );

  const listEmpty = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingWrap}>
          <Skeleton height={68} borderRadius={18} />
          <Skeleton height={68} borderRadius={18} />
          <Skeleton height={68} borderRadius={18} />
        </View>
      );
    }

    if (isError) {
      return (
        <View style={styles.stateWrap}>
          <EmptyState
            Icon={Receipt}
            title="Could not load history"
            body="Something went wrong while fetching transactions for this book."
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading transactions"
            onPress={() => void refetch()}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.primaryBtnText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
              Retry
            </Text>
          </Pressable>
        </View>
      );
    }

    if (transactions.length === 0) {
      return (
        <View style={styles.stateWrap}>
          <EmptyState
            Icon={Receipt}
            title="No transactions yet"
            body="Expenses, income, and transfers in this book will appear here."
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add your first expense"
            onPress={() => router.push({ pathname: "/add", params: { type: "expense" } })}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.primaryBtnText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
              Add your first expense
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.stateWrap}>
        <EmptyState
          Icon={Search}
          title="No matching transactions"
          body="Try adjusting your search or clearing the active filters."
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear filters"
          onPress={clearAllFilters}
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.primaryBtnText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
            Clear filters
          </Text>
        </Pressable>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top"]}>
      {/* Top Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <ArrowLeft size={18} color={colors.text} />
        </Pressable>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.headerTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            Transactions
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.headerBook, { color: colors.textSecondary, fontFamily: fonts.medium }]}
          >
            {activeLedger?.name ?? "My money"}
          </Text>
        </View>
      </View>

      {/* Search & Filters */}
      <View style={[styles.filtersPanel, { borderBottomColor: colors.border }]}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Search size={16} color={colors.textSecondary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search merchant, note, or category"
            placeholderTextColor={colors.textSecondary}
            accessibilityLabel="Search merchant, note, or category"
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            style={[styles.searchInput, { color: colors.text, fontFamily: fonts.medium }]}
          />
          {search.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setSearch("")}
              hitSlop={8}
              style={styles.clearIconBtn}
            >
              <X size={15} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {/* Month Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: selectedMonth === "all" }}
            onPress={() => {
              setSelectedMonth("all");
              announceFilter("Showing all months");
            }}
            style={[
              styles.chip,
              {
                backgroundColor: selectedMonth === "all" ? colors.primary : colors.surface,
                borderColor: selectedMonth === "all" ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color: selectedMonth === "all" ? colors.onPrimary : colors.text,
                  fontFamily: selectedMonth === "all" ? fonts.bold : fonts.medium,
                },
              ]}
            >
              All months
            </Text>
          </Pressable>

          {availableMonths.map((monthKey) => {
            const isSelected = selectedMonth === monthKey;
            const label = formatMonthKeyLabel(monthKey);
            return (
              <Pressable
                key={monthKey}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  setSelectedMonth(monthKey);
                  announceFilter(`Filtered to ${label}`);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isSelected ? colors.onPrimary : colors.text,
                      fontFamily: isSelected ? fonts.bold : fonts.medium,
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Category Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: selectedCategoryId === "all" }}
            onPress={() => {
              setSelectedCategoryId("all");
              announceFilter("Showing all categories");
            }}
            style={[
              styles.chip,
              {
                backgroundColor: selectedCategoryId === "all" ? colors.primary : colors.surface,
                borderColor: selectedCategoryId === "all" ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                {
                  color: selectedCategoryId === "all" ? colors.onPrimary : colors.text,
                  fontFamily: selectedCategoryId === "all" ? fonts.bold : fonts.medium,
                },
              ]}
            >
              All categories
            </Text>
          </Pressable>

          {categoryList.map((cat) => {
            const isSelected = selectedCategoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  setSelectedCategoryId(cat.id);
                  announceFilter(`Filtered to category ${cat.name}`);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isSelected ? colors.primary : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isSelected ? colors.onPrimary : colors.text,
                      fontFamily: isSelected ? fonts.bold : fonts.medium,
                    },
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}

          {selectedCategoryId === "uncategorised" ||
          transactions.some((t) => !t.category_id || !categoryList.some((c) => c.id === t.category_id)) ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: selectedCategoryId === "uncategorised" }}
              onPress={() => {
                setSelectedCategoryId("uncategorised");
                announceFilter("Filtered to category Uncategorised");
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedCategoryId === "uncategorised" ? colors.primary : colors.surface,
                  borderColor: selectedCategoryId === "uncategorised" ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color: selectedCategoryId === "uncategorised" ? colors.onPrimary : colors.text,
                    fontFamily: selectedCategoryId === "uncategorised" ? fonts.bold : fonts.medium,
                  },
                ]}
              >
                Uncategorised
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>

        {/* Active Scope / Summary Bar */}
        <View style={styles.summaryRow}>
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.summaryText, { color: colors.textSecondary, fontFamily: fonts.medium }]}
          >
            {isLoading
              ? "Loading transactions..."
              : `${filteredTransactions.length} ${filteredTransactions.length === 1 ? "match" : "matches"}`}
            {selectedStatus === "confirmed" && selectedType === "expense" ? " · Confirmed expenses" : ""}
          </Text>
          {hasActiveFilters ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear filters"
              onPress={clearAllFilters}
              style={styles.clearLink}
            >
              <Text style={[styles.clearLinkText, { color: colors.primary, fontFamily: fonts.bold }]}>
                Clear filters
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Virtualized History List */}
      <FlatList
        data={flatItems}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={16}
        maxToRenderPerBatch={12}
        windowSize={7}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 16 },
        ]}
        ListEmptyComponent={listEmpty}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontSize: 20,
  },
  headerBook: {
    fontSize: 13,
  },
  filtersPanel: {
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBox: {
    marginHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    minHeight: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
  },
  clearIconBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  chipsRow: {
    paddingHorizontal: 20,
    gap: 8,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: "center",
  },
  chipText: {
    fontSize: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    minHeight: 28,
  },
  summaryText: {
    fontSize: 12,
  },
  clearLink: {
    minHeight: 32,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  clearLinkText: {
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  dateHeader: {
    fontSize: 11,
    letterSpacing: 0.8,
    marginTop: 10,
    marginBottom: 8,
  },
  itemWrap: {
    marginBottom: 8,
  },
  loadingWrap: {
    gap: 10,
    paddingTop: 16,
  },
  stateWrap: {
    alignItems: "center",
    gap: 16,
    paddingBottom: 32,
  },
  primaryBtn: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    fontSize: 14,
  },
});

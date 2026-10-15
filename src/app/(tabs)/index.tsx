import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Svg, { Path, Defs, LinearGradient, Stop } from "react-native-svg";
import { useTheme, fonts } from "@/theme";
import { useAccounts } from "@/features/accounts/hooks";
import { AccountsCarousel } from "@/features/accounts/components/AccountsCarousel";
import { AddAccountModal } from "@/features/accounts/components/AddAccountModal";
import { formatMoney } from "@/lib/money";
import { getGreeting } from "@/lib/dates";
import {
  Bell,
  Eye,
  EyeOff,
  Plus,
  ArrowUp,
  ArrowRightLeft,
  MoreHorizontal,
  TrendingDown,
  TrendingUp,
  ChevronRight,
  BarChart3,
} from "lucide-react-native";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { data: accounts = [], isLoading } = useAccounts();
  const [addAccountVisible, setAddAccountVisible] = useState(false);
  const [isBalanceHidden, setIsBalanceHidden] = useState(false);
  const [overviewPeriod, setOverviewPeriod] = useState<"month" | "week" | "today">("month");

  // Spendable balance calculation
  const spendableAccounts = accounts.filter((a) => a.include_in_spendable && !a.is_archived);
  const totalSpendableBalance = spendableAccounts.reduce((sum, a) => sum + (a.balance || 0), 0);

  const greeting = getGreeting();
  const userName = "Shivam";

  const handleToggleBalance = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsBalanceHidden((prev) => !prev);
  };

  const handleOpenAddModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAddAccountVisible(true);
  };

  const handleOpenSettings = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/settings");
  };

  // Sample data for Overview cards aligned with moodboard
  const overviewData = {
    month: {
      incomePaise: 8500000, // ₹85,000
      incomeChange: "+8.2%",
      expensePaise: 4238000, // ₹42,380
      expenseChange: "+4.1%",
    },
    week: {
      incomePaise: 2000000, // ₹20,000
      incomeChange: "+5.0%",
      expensePaise: 1140000, // ₹11,400
      expenseChange: "-2.4%",
    },
    today: {
      incomePaise: 0,
      incomeChange: "0%",
      expensePaise: 45000, // ₹450
      expenseChange: "-12%",
    },
  };

  const currentOverview = overviewData[overviewPeriod];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 8,
            paddingBottom: Math.max(insets.bottom + 80, 100),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Top Greeting Row (Moodboard Screen 2) */}
        <View style={styles.topGreetingRow}>
          <View style={styles.greetingLeft}>
            {/* User Avatar Circle [S] */}
            <View
              style={[
                styles.avatarCircle,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.avatarInitial, { color: colors.primary, fontFamily: fonts.bold }]}>
                {userName.charAt(0)}
              </Text>
            </View>

            {/* Greeting & Name */}
            <View style={styles.greetingTextCol}>
              <Text style={[styles.greetingSubtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                {greeting}
              </Text>
              <Text style={[styles.greetingName, { color: colors.text, fontFamily: fonts.bold }]}>
                {userName}
              </Text>
            </View>
          </View>

          {/* Notification / Settings Bell */}
          <TouchableOpacity
            style={[styles.bellBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={handleOpenSettings}
            activeOpacity={0.7}
            accessibilityLabel="Open settings and notifications"
          >
            <Bell size={18} color={colors.text} />
            <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
          </TouchableOpacity>
        </View>

        {/* 2. Total Balance Hero Card with Sparkline (Moodboard Screen 2) */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: isDark ? "#000" : "rgba(0,0,0,0.06)",
            },
          ]}
        >
          <View style={styles.heroTopRow}>
            <Text style={[styles.heroLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Total Balance
            </Text>
            <TouchableOpacity onPress={handleToggleBalance} hitSlop={10} activeOpacity={0.7}>
              {isBalanceHidden ? (
                <EyeOff size={18} color={colors.textSecondary} />
              ) : (
                <Eye size={18} color={colors.textSecondary} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.heroMiddleRow}>
            <View style={styles.heroBalanceCol}>
              <Text style={[styles.heroAmount, { color: colors.text, fontFamily: fonts.bold }]}>
                {isLoading ? "••••••" : isBalanceHidden ? "••••••" : formatMoney(totalSpendableBalance)}
              </Text>

              <View style={styles.trendRow}>
                <TrendingUp size={14} color={colors.positive} />
                <Text style={[styles.trendText, { color: colors.positive, fontFamily: fonts.semibold }]}>
                  ▲ +12.4%
                </Text>
                <Text style={[styles.trendPeriod, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                  this month
                </Text>
              </View>
            </View>

            {/* Sparkline Wave Curve */}
            <View style={styles.sparklineContainer}>
              <Svg width="110" height="52" viewBox="0 0 110 52">
                <Defs>
                  <LinearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor={colors.primary} stopOpacity="0.25" />
                    <Stop offset="100%" stopColor={colors.primary} stopOpacity="0.0" />
                  </LinearGradient>
                </Defs>
                <Path
                  d="M 0 38 C 25 38, 35 46, 55 30 C 75 14, 85 24, 110 8 L 110 52 L 0 52 Z"
                  fill="url(#heroGrad)"
                />
                <Path
                  d="M 0 38 C 25 38, 35 46, 55 30 C 75 14, 85 24, 110 8"
                  fill="none"
                  stroke={colors.primary}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </Svg>
            </View>
          </View>
        </View>

        {/* 3. 4-Action Quick Circles (Moodboard Screen 2) */}
        <View style={styles.quickActionsRow}>
          {/* Add Expense (Primary dark/emerald circle) */}
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => router.push("/add")}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.actionCircle,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <Plus size={20} color={colors.text} strokeWidth={2.6} />
            </View>
            <Text style={[styles.actionLabel, { color: colors.text, fontFamily: fonts.medium }]}>
              Add Expense
            </Text>
          </TouchableOpacity>

          {/* Add Income */}
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => router.push("/add")}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.actionCircle,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <ArrowUp size={19} color={colors.positive} strokeWidth={2.4} />
            </View>
            <Text style={[styles.actionLabel, { color: colors.text, fontFamily: fonts.medium }]}>
              Add Income
            </Text>
          </TouchableOpacity>

          {/* Transfer */}
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => router.push("/add")}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.actionCircle,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <ArrowRightLeft size={18} color={colors.info} strokeWidth={2.2} />
            </View>
            <Text style={[styles.actionLabel, { color: colors.text, fontFamily: fonts.medium }]}>
              Transfer
            </Text>
          </TouchableOpacity>

          {/* More */}
          <TouchableOpacity
            style={styles.actionItem}
            onPress={handleOpenAddModal}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.actionCircle,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <MoreHorizontal size={19} color={colors.textSecondary} strokeWidth={2.2} />
            </View>
            <Text style={[styles.actionLabel, { color: colors.text, fontFamily: fonts.medium }]}>
              More
            </Text>
          </TouchableOpacity>
        </View>

        {/* 4. Overview Section (Income vs Expenses Dual Cards) */}
        <View style={styles.overviewSection}>
          <View style={styles.overviewHeader}>
            <Text style={[styles.overviewTitle, { color: colors.text, fontFamily: fonts.bold }]}>
              Overview
            </Text>

            {/* Time Filter Pill */}
            <TouchableOpacity
              style={[styles.filterPill, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => {
                Haptics.selectionAsync();
                setOverviewPeriod((prev) => (prev === "month" ? "week" : prev === "week" ? "today" : "month"));
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterPillText, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                {overviewPeriod === "month" ? "This month ▾" : overviewPeriod === "week" ? "This week ▾" : "Today ▾"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Dual Cards */}
          <View style={styles.dualCardsRow}>
            {/* Income Card */}
            <View
              style={[
                styles.overviewCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.cardTypeLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                Income
              </Text>
              <Text style={[styles.cardAmount, { color: colors.text, fontFamily: fonts.bold }]}>
                {formatMoney(currentOverview.incomePaise)}
              </Text>
              <View style={styles.cardChangeRow}>
                <TrendingUp size={12} color={colors.positive} />
                <Text style={[styles.cardChangeText, { color: colors.positive, fontFamily: fonts.semibold }]}>
                  {currentOverview.incomeChange}
                </Text>
              </View>
            </View>

            {/* Expenses Card */}
            <View
              style={[
                styles.overviewCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.cardTypeLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                Expenses
              </Text>
              <Text style={[styles.cardAmount, { color: colors.text, fontFamily: fonts.bold }]}>
                {formatMoney(currentOverview.expensePaise)}
              </Text>
              <View style={styles.cardChangeRow}>
                <TrendingDown size={12} color={colors.negative} />
                <Text style={[styles.cardChangeText, { color: colors.negative, fontFamily: fonts.semibold }]}>
                  {currentOverview.expenseChange}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* 5. Smart Spending Insight Banner (Moodboard Screen 2) */}
        <TouchableOpacity
          style={[styles.insightBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => router.push("/(tabs)/insights")}
          activeOpacity={0.8}
        >
          <View style={[styles.insightIconBox, { backgroundColor: `${colors.primary}1F` }]}>
            <BarChart3 size={18} color={colors.primary} />
          </View>
          <View style={styles.insightTextCol}>
            <Text style={[styles.insightTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
              {"You're 22% below your usual spending"}
            </Text>
            <Text style={[styles.insightSub, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
              Keep it up!
            </Text>
          </View>
          <ChevronRight size={16} color={colors.textSecondary} />
        </TouchableOpacity>

        {/* 6. Dynamic Multi-Bank Carousel */}
        <AccountsCarousel
          accounts={accounts}
          onAddAccount={handleOpenAddModal}
        />
      </ScrollView>

      {/* Add Bank Modal */}
      <AddAccountModal
        visible={addAccountVisible}
        onClose={() => setAddAccountVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 20,
  },
  topGreetingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  greetingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontSize: 18,
  },
  greetingTextCol: {
    gap: 1,
  },
  greetingSubtitle: {
    fontSize: 12,
    lineHeight: 15,
  },
  greetingName: {
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: -0.3,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  unreadDot: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  heroCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    gap: 14,
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroLabel: {
    fontSize: 13,
  },
  heroMiddleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  heroBalanceCol: {
    gap: 6,
  },
  heroAmount: {
    fontSize: 34,
    letterSpacing: -0.5,
    lineHeight: 40,
    fontVariant: ["tabular-nums"],
  },
  trendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  trendText: {
    fontSize: 12,
  },
  trendPeriod: {
    fontSize: 12,
  },
  sparklineContainer: {
    width: 110,
    height: 52,
    justifyContent: "flex-end",
  },
  quickActionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 4,
  },
  actionItem: {
    alignItems: "center",
    gap: 8,
    width: 72,
  },
  actionCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionLabel: {
    fontSize: 11.5,
    textAlign: "center",
  },
  overviewSection: {
    gap: 12,
  },
  overviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  overviewTitle: {
    fontSize: 17,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 12,
  },
  dualCardsRow: {
    flexDirection: "row",
    gap: 12,
  },
  overviewCard: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
  },
  cardTypeLabel: {
    fontSize: 12,
  },
  cardAmount: {
    fontSize: 20,
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
  cardChangeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  cardChangeText: {
    fontSize: 11,
  },
  insightBanner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  insightIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  insightTextCol: {
    flex: 1,
    gap: 2,
  },
  insightTitle: {
    fontSize: 13,
  },
  insightSub: {
    fontSize: 11.5,
  },
});

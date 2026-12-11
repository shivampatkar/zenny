import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CheckCircle2,
  ChevronRight,
  Landmark,
  Plus,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from "lucide-react-native";
import { useTheme } from "@/theme";
import { PressableScale } from "@/components/PressableScale";
import { useAccounts } from "@/features/accounts/hooks";
import { useMarkEmiPaid, useSpendable } from "@/features/reserves/hooks";
import { SpendableBreakdownItem } from "@/features/reserves/types";
import { formatMoney } from "@/lib/money";

export default function SpendableBreakdownScreen() {
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  const { summary, isLoading, isError, refetch } = useSpendable();
  const { data: accounts } = useAccounts();
  const markEmiPaidMutation = useMarkEmiPaid();

  const handleMarkPaid = async (item: SpendableBreakdownItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await markEmiPaidMutation.mutateAsync(item.reserve.id);
  };

  const getKindBadge = (kind: string) => {
    switch (kind) {
      case "emi":
        return { label: "EMI", color: "#A855F7", bg: "rgba(168, 85, 247, 0.12)" };
      case "goal":
        return { label: "Goal", color: "#F59E0B", bg: "rgba(245, 158, 11, 0.12)" };
      case "emergency":
        return { label: "Emergency", color: "#10B981", bg: "rgba(16, 185, 129, 0.12)" };
      default:
        return { label: "Reserve", color: colors.textSecondary, bg: colors.surfaceElevated };
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            Spendable Breakdown
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            How your safe-to-spend money is calculated
          </Text>
        </View>
        <PressableScale
          haptic
          onPress={() => router.back()}
          style={[styles.closeButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <X size={18} color={colors.text} />
        </PressableScale>
      </View>

      {isError ? (
        <Pressable accessibilityRole="button" onPress={refetch} style={{ padding: 16 }}>
          <Text style={{ color: colors.primary }}>Balance unavailable · Retry</Text>
        </Pressable>
      ) : isLoading || !summary ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Main Hero Calculation Card */}
          <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.heroEquationRow}>
              <View style={styles.equationCol}>
                <Text style={[styles.equationLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  Liquid Balances
                </Text>
                <Text style={[styles.equationValue, { color: colors.text, fontFamily: fonts.bold }]}>
                  {formatMoney(summary.total_included_balance)}
                </Text>
              </View>

              <Text style={[styles.operatorText, { color: colors.textSecondary, fontFamily: fonts.bold }]}>
                −
              </Text>

              <View style={styles.equationCol}>
                <Text style={[styles.equationLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  Reserved Holds
                </Text>
                <Text style={[styles.equationValue, { color: colors.negative, fontFamily: fonts.bold }]}>
                  {formatMoney(summary.total_reserved_hold)}
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.heroResultRow}>
              <View>
                <Text style={[styles.resultLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  Spendable Money
                </Text>
                <Text
                  style={[
                    styles.resultValue,
                    {
                      color: summary.spendable >= 0 ? colors.positive : colors.negative,
                      fontFamily: fonts.extrabold,
                    },
                  ]}
                >
                  {formatMoney(summary.spendable)}
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      summary.spendable >= 0 ? "rgba(34, 197, 139, 0.12)" : "rgba(248, 113, 113, 0.12)",
                  },
                ]}
              >
                <ShieldCheck
                  size={14}
                  color={summary.spendable >= 0 ? colors.positive : colors.negative}
                />
                <Text
                  style={[
                    styles.statusBadgeText,
                    {
                      color: summary.spendable >= 0 ? colors.positive : colors.negative,
                      fontFamily: fonts.bold,
                    },
                  ]}
                >
                  {summary.spendable >= 0 ? "Safe Balance" : "Over-committed"}
                </Text>
              </View>
            </View>
          </View>

          {/* Daily Safe to Spend Tile */}
          <View
            style={[
              styles.dailyCard,
              { backgroundColor: "rgba(34, 197, 139, 0.08)", borderColor: "rgba(34, 197, 139, 0.2)" },
            ]}
          >
            <View style={styles.dailyLeft}>
              <View style={[styles.dailyIconBox, { backgroundColor: "rgba(34, 197, 139, 0.16)" }]}>
                <Sparkles size={20} color={colors.positive} />
              </View>
              <View>
                <Text style={[styles.dailyLabel, { color: colors.text, fontFamily: fonts.bold }]}>
                  Safe to spend today
                </Text>
                <Text style={[styles.dailySubtext, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  {summary.days_left} days remaining in this month
                </Text>
              </View>
            </View>
            <Text style={[styles.dailyAmount, { color: colors.positive, fontFamily: fonts.extrabold }]}>
              {formatMoney(summary.safe_today)}
            </Text>
          </View>

          {/* Section: Monthly Reserves */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
              Monthly Reserves Held ({summary.items.length})
            </Text>
            <Pressable
              onPress={() => router.push("/reserves" as any)}
              hitSlop={8}
              style={styles.manageLink}
            >
              <Text style={[styles.manageLinkText, { color: colors.primary, fontFamily: fonts.bold }]}>
                Manage
              </Text>
              <ChevronRight size={14} color={colors.primary} />
            </Pressable>
          </View>

          {summary.items.map((item) => {
            const badge = getKindBadge(item.reserve.kind);
            return (
              <View
                key={item.reserve.id}
                style={[
                  styles.reserveRow,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <View style={styles.reserveMain}>
                  <View style={styles.reserveTitleRow}>
                    <View style={[styles.kindPill, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.kindPillText, { color: badge.color, fontFamily: fonts.bold }]}>
                        {badge.label}
                      </Text>
                    </View>
                    <Text
                      style={[styles.reserveName, { color: colors.text, fontFamily: fonts.bold }]}
                      numberOfLines={1}
                    >
                      {item.reserve.name}
                    </Text>
                  </View>

                  <View style={styles.reserveMetaRow}>
                    <Text style={[styles.reserveMeta, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                      Target: {formatMoney(item.monthly_hold)}/mo
                    </Text>
                    {item.reserve.due_day ? (
                      <Text style={[styles.reserveMeta, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                        · Due {item.reserve.due_day}th
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.reserveActionCol}>
                  {item.is_fully_paid ? (
                    <View style={styles.paidBadge}>
                      <CheckCircle2 size={16} color={colors.positive} />
                      <Text style={[styles.paidText, { color: colors.positive, fontFamily: fonts.bold }]}>
                        Paid
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.unpaidCol}>
                      <Text style={[styles.remainingHoldText, { color: colors.negative, fontFamily: fonts.bold }]}>
                        Hold {formatMoney(item.remaining_hold)}
                      </Text>
                      {item.reserve.kind === "emi" ? (
                        <PressableScale
                          haptic
                          onPress={() => handleMarkPaid(item)}
                          style={[styles.markPaidButton, { backgroundColor: colors.primary }]}
                        >
                          <Text style={[styles.markPaidButtonText, { fontFamily: fonts.bold }]}>
                            Mark Paid
                          </Text>
                        </PressableScale>
                      ) : null}
                    </View>
                  )}
                </View>
              </View>
            );
          })}

          {/* Section: Accounts Included */}
          <View style={[styles.sectionHeader, { marginTop: 16 }]}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
              Accounts in Spendable
            </Text>
          </View>

          <View style={[styles.accountsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {(accounts ?? [])
              .filter((acc) => !acc.is_archived)
              .map((acc, index, arr) => (
                <View
                  key={acc.id}
                  style={[
                    styles.accountItem,
                    index < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
                  ]}
                >
                  <View style={styles.accountLeft}>
                    {acc.type === "cash" ? (
                      <Wallet size={18} color={colors.primary} />
                    ) : (
                      <Landmark size={18} color={colors.primary} />
                    )}
                    <View>
                      <Text style={[styles.accountName, { color: colors.text, fontFamily: fonts.bold }]}>
                        {acc.name}
                      </Text>
                      <Text style={[styles.accountStatus, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                        {acc.include_in_spendable ? "Included in Spendable" : "Excluded"}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[
                      styles.accountBalance,
                      {
                        color: acc.include_in_spendable ? colors.text : colors.textSecondary,
                        fontFamily: fonts.bold,
                      },
                    ]}
                  >
                    {formatMoney(acc.balance)}
                  </Text>
                </View>
              ))}
          </View>

          {/* Bottom Action */}
          <PressableScale
            haptic
            onPress={() => router.push("/reserves/add" as any)}
            style={[styles.addReserveButton, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
          >
            <Plus size={18} color={colors.text} />
            <Text style={[styles.addReserveButtonText, { color: colors.text, fontFamily: fonts.bold }]}>
              Create New Reserve (EMI / Goal)
            </Text>
          </PressableScale>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 16,
  },

  heroCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  heroEquationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  equationCol: {
    gap: 4,
  },
  equationLabel: {
    fontSize: 11,
  },
  equationValue: {
    fontSize: 18,
  },
  operatorText: {
    fontSize: 22,
    marginHorizontal: 8,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  heroResultRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  resultLabel: {
    fontSize: 12,
  },
  resultValue: {
    fontSize: 28,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
  },

  dailyCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  dailyLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  dailyIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  dailyLabel: {
    fontSize: 14,
  },
  dailySubtext: {
    fontSize: 11,
    marginTop: 2,
  },
  dailyAmount: {
    fontSize: 20,
    letterSpacing: -0.3,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 15,
  },
  manageLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  manageLinkText: {
    fontSize: 13,
  },

  reserveRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  reserveMain: {
    flex: 1,
    gap: 4,
    paddingRight: 10,
  },
  reserveTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  kindPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  kindPillText: {
    fontSize: 10,
  },
  reserveName: {
    fontSize: 14,
    flex: 1,
  },
  reserveMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  reserveMeta: {
    fontSize: 11,
  },
  reserveActionCol: {
    alignItems: "flex-end",
  },
  paidBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  paidText: {
    fontSize: 12,
  },
  unpaidCol: {
    alignItems: "flex-end",
    gap: 6,
  },
  remainingHoldText: {
    fontSize: 13,
  },
  markPaidButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  markPaidButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
  },

  accountsCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  accountItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  accountLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  accountName: {
    fontSize: 14,
  },
  accountStatus: {
    fontSize: 11,
    marginTop: 2,
  },
  accountBalance: {
    fontSize: 14,
  },

  addReserveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 8,
  },
  addReserveButtonText: {
    fontSize: 14,
  },
});

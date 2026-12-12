import React from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import Animated, { FadeInRight } from "react-native-reanimated";
import { useTheme } from "@/theme";
import { PressableScale } from "@/components/PressableScale";
import { Skeleton } from "@/components/Skeleton";
import { Account } from "../types";
import { formatMoney } from "@/lib/money";
import { Landmark, Wallet, Plus, PiggyBank, type LucideIcon } from "lucide-react-native";

export interface AccountsCarouselProps {
  accounts: Account[];
  isLoading?: boolean;
  onAddAccount: () => void;
  onSelectAccount?: (account: Account) => void;
}

const ACCOUNT_ICONS: Record<Account["type"], LucideIcon> = {
  bank: Landmark,
  cash: Wallet,
  savings: PiggyBank,
};

export const AccountsCarousel: React.FC<AccountsCarouselProps> = ({
  accounts,
  isLoading = false,
  onAddAccount,
  onSelectAccount,
}) => {
  const { colors, fonts } = useTheme();

  const totalBalance = accounts.reduce((sum, acc) => sum + (acc.balance || 0), 0);

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            Accounts
          </Text>
          {isLoading ? (
            <Skeleton width={96} height={12} borderRadius={6} style={styles.totalSkeleton} />
          ) : (
            <Text
              style={[
                styles.totalLabel,
                { color: colors.textSecondary, fontFamily: fonts.medium, fontVariant: ["tabular-nums"] },
              ]}
            >
              Total: {formatMoney(totalBalance)}
            </Text>
          )}
        </View>

        <PressableScale
          haptic
          onPress={onAddAccount}
          accessibilityRole="button"
          accessibilityLabel="Add account"
          style={[styles.addPill, { backgroundColor: colors.surfaceElevated }]}
        >
          <Plus size={14} color={colors.primary} strokeWidth={2.4} />
          <Text style={[styles.addPillText, { color: colors.primary, fontFamily: fonts.bold }]}>
            Add account
          </Text>
        </PressableScale>
      </View>

      {!isLoading && accounts.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.emptyIconBox, { backgroundColor: colors.primary + "14" }]}>
            <Landmark size={18} color={colors.primary} />
          </View>
          <View style={styles.emptyTextCol}>
            <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
              No accounts in this book yet
            </Text>
            <Text style={[styles.emptyBody, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
              Add a bank account or cash wallet to track balances.
            </Text>
          </View>
          <PressableScale
            haptic
            onPress={onAddAccount}
            accessibilityRole="button"
            accessibilityLabel="Add account"
            style={[styles.emptyCta, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.emptyCtaText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
              Add account
            </Text>
          </PressableScale>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          style={styles.scroll}
        >
          {isLoading
            ? [0, 1, 2].map((i) => (
                <Skeleton key={i} width={148} height={112} borderRadius={20} />
              ))
            : accounts.map((account, index) => {
                const Icon = ACCOUNT_ICONS[account.type] ?? Landmark;
                return (
                  <Animated.View key={account.id} entering={FadeInRight.delay(index * 70).duration(320)}>
                    <PressableScale
                      haptic
                      onPress={() => onSelectAccount?.(account)}
                      accessibilityRole="button"
                      accessibilityLabel={`${account.name}, balance ${formatMoney(account.balance || 0)}`}
                      style={[styles.accountCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    >
                      <View style={styles.cardTop}>
                        <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated }]}>
                          <Icon size={17} color={colors.text} />
                        </View>
                        {account.last4 ? (
                          <View style={[styles.last4Badge, { backgroundColor: colors.surfaceElevated }]}>
                            <Text style={[styles.last4Text, { color: colors.textSecondary, fontFamily: fonts.bold }]}>
                              •• {account.last4}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <View>
                        <Text
                          numberOfLines={1}
                          style={[styles.accountName, { color: colors.textSecondary, fontFamily: fonts.medium }]}
                        >
                          {account.name}
                        </Text>
                        <Text
                          style={[
                            styles.balanceText,
                            { color: colors.text, fontFamily: fonts.bold, fontVariant: ["tabular-nums"] },
                          ]}
                        >
                          {formatMoney(account.balance || 0)}
                        </Text>
                      </View>
                    </PressableScale>
                  </Animated.View>
                );
              })}

          {!isLoading ? (
            <Animated.View entering={FadeInRight.delay(accounts.length * 70).duration(320)}>
              <PressableScale
                haptic
                onPress={onAddAccount}
                accessibilityRole="button"
                accessibilityLabel="Add account"
                style={[styles.addCardButton, { borderColor: colors.border, backgroundColor: colors.surface }]}
              >
                <View style={[styles.addIconCircle, { backgroundColor: colors.primary + "14" }]}>
                  <Plus size={20} color={colors.primary} />
                </View>
                <Text style={[styles.addCardText, { color: colors.text, fontFamily: fonts.bold }]}>
                  Add account
                </Text>
                <Text style={[styles.addCardSub, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                  Bank, card, or cash
                </Text>
              </PressableScale>
            </Animated.View>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 18,
  },
  totalLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  totalSkeleton: {
    marginTop: 6,
  },
  addPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: 18,
    gap: 4,
  },
  addPillText: {
    fontSize: 12,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    alignItems: "flex-start",
  },
  emptyIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTextCol: {
    gap: 2,
  },
  emptyTitle: {
    fontSize: 14,
  },
  emptyBody: {
    fontSize: 12,
    lineHeight: 17,
  },
  emptyCta: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCtaText: {
    fontSize: 13,
  },
  scroll: {
    marginHorizontal: -20,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 12,
  },
  accountCard: {
    width: 148,
    minHeight: 112,
    padding: 14,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: "space-between",
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  last4Badge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  last4Text: {
    fontSize: 10,
  },
  accountName: {
    fontSize: 12,
    marginBottom: 2,
  },
  balanceText: {
    fontSize: 17,
  },
  addCardButton: {
    width: 136,
    minHeight: 112,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  addCardText: {
    fontSize: 13,
  },
  addCardSub: {
    fontSize: 10,
    textAlign: "center",
  },
});

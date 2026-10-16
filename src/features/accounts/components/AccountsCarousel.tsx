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
            Accounts & banks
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
          accessibilityLabel="Add bank account"
          style={[styles.addPill, { backgroundColor: colors.surfaceElevated }]}
        >
          <Plus size={14} color={colors.text} />
          <Text style={[styles.addPillText, { color: colors.text, fontFamily: fonts.bold }]}>Add bank</Text>
        </PressableScale>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        // Let cards bleed to the screen edge instead of stopping at the 20px page padding.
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
              accessibilityLabel="Add a bank account"
              style={[styles.addCardButton, { borderColor: colors.border }]}
            >
              <View style={[styles.addIconCircle, { backgroundColor: colors.surfaceElevated }]}>
                <Plus size={20} color={colors.text} />
              </View>
              <Text style={[styles.addCardText, { color: colors.text, fontFamily: fonts.bold }]}>Add bank</Text>
              <Text style={[styles.addCardSub, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                HDFC, SBI, ICICI, etc.
              </Text>
            </PressableScale>
          </Animated.View>
        ) : null}
      </ScrollView>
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
    fontSize: 16,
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
    height: 32,
    borderRadius: 16,
    gap: 4,
  },
  addPillText: {
    fontSize: 12,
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
    width: 130,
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

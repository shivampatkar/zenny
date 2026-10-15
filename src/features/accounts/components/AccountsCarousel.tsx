import React from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { Account } from "../types";
import { formatMoney } from "@/lib/money";
import { Landmark, Wallet, Plus, CreditCard } from "lucide-react-native";

export interface AccountsCarouselProps {
  accounts: Account[];
  onAddAccount: () => void;
  onSelectAccount?: (account: Account) => void;
}

export const AccountsCarousel: React.FC<AccountsCarouselProps> = ({
  accounts,
  onAddAccount,
  onSelectAccount,
}) => {
  const { colors, fonts } = useTheme() as any;

  const totalBalance = accounts.reduce((sum, acc) => sum + (acc.balance || 0), 0);

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts?.bold || "System" }]}>
            Accounts & Banks
          </Text>
          <Text style={[styles.totalLabel, { color: colors.textSecondary, fontFamily: fonts?.medium || "System" }]}>
            Total: {formatMoney(totalBalance)}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.addPill, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onAddAccount();
          }}
          activeOpacity={0.7}
        >
          <Plus size={14} color={colors.primary} />
          <Text style={[styles.addPillText, { color: colors.primary, fontFamily: fonts?.bold || "System" }]}>
            Add Bank
          </Text>
        </TouchableOpacity>
      </View>

      {/* Cards Scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {accounts.map((account) => {
          const isBank = account.type === "bank";
          const isCash = account.type === "cash";

          return (
            <TouchableOpacity
              key={account.id}
              style={[
                styles.accountCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => onSelectAccount?.(account)}
              activeOpacity={0.8}
            >
              <View style={styles.cardTop}>
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: colors.surfaceElevated,
                    },
                  ]}
                >
                  {isBank && <Landmark size={18} color={colors.info} />}
                  {isCash && <Wallet size={18} color={colors.primary} />}
                  {account.type === "savings" && <CreditCard size={18} color="#C084FC" />}
                </View>

                {account.last4 && (
                  <View style={[styles.last4Badge, { backgroundColor: colors.surfaceElevated }]}>
                    <Text style={[styles.last4Text, { color: colors.textSecondary }]}>
                      •• {account.last4}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.cardBottom}>
                <Text
                  style={[styles.accountName, { color: colors.textSecondary, fontFamily: fonts?.medium || "System" }]}
                  numberOfLines={1}
                >
                  {account.name}
                </Text>
                <Text
                  style={[
                    styles.balanceText,
                    { color: colors.text, fontFamily: fonts?.bold || "System" },
                  ]}
                >
                  {formatMoney(account.balance)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {/* Add Account Card Button */}
        <TouchableOpacity
          style={[
            styles.addCardButton,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onAddAccount();
          }}
          activeOpacity={0.7}
        >
          <View style={[styles.addIconCircle, { backgroundColor: colors.surface }]}>
            <Plus size={22} color={colors.primary} />
          </View>
          <Text style={[styles.addCardText, { color: colors.text, fontFamily: fonts?.bold || "System" }]}>
            Add Bank
          </Text>
          <Text style={[styles.addCardSub, { color: colors.textSecondary }]}>
            HDFC, SBI, ICICI, etc.
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
  },
  totalLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  addPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  addPillText: {
    fontSize: 12,
  },
  scrollContent: {
    paddingRight: 20,
    gap: 12,
  },
  accountCard: {
    width: 148,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "space-between",
    minHeight: 112,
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
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  last4Text: {
    fontSize: 10,
    fontWeight: "600",
  },
  cardBottom: {
    marginTop: 14,
  },
  accountName: {
    fontSize: 12,
    marginBottom: 2,
  },
  balanceText: {
    fontSize: 16,
  },
  addCardButton: {
    width: 130,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 112,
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

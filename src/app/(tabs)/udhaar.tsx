import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HandCoins,
  History,
  MessageCircle,
  Plus,
  QrCode,
} from "lucide-react-native";
import { useTheme } from "@/theme";
import { Screen } from "@/components/Screen";
import { PressableScale } from "@/components/PressableScale";
import { EmptyState } from "@/components/EmptyState";
import { useSettleFriendUdhaar, useUdhaarOverview } from "@/features/udhaar/hooks";
import { FriendSummary } from "@/features/udhaar/types";
import { generateWhatsAppReminderUrl } from "@/features/udhaar/utils";
import { useUpiSettings } from "@/features/profile/useUpiSettings";
import { UpiQrModal } from "@/features/udhaar/components/UpiQrModal";
import { formatRelativeDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export default function UdhaarScreen() {
  const { colors, fonts } = useTheme();
  const { overview, isLoading } = useUdhaarOverview();
  const settleMutation = useSettleFriendUdhaar();
  const { upiId, payeeName } = useUpiSettings();
  const [selectedFriendForQr, setSelectedFriendForQr] = useState<FriendSummary | null>(null);
  const [expandedFriend, setExpandedFriend] = useState<string | null>(null);

  const handleRemind = async (friend: FriendSummary) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const lastNote = friend.entries.find((e) => e.status === "open")?.note;
    const url = generateWhatsAppReminderUrl(
      friend.friend_name,
      friend.friend_phone,
      friend.net_balance,
      lastNote,
      { upiId, payeeName }
    );

    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert(
        "WhatsApp Not Available",
        `Could not open WhatsApp. Here is the reminder:\n\n"Hey ${friend.friend_name}! Just a gentle reminder regarding ${formatMoney(Math.abs(friend.net_balance))} on Zenny. Whenever you get a moment! 👍"`
      );
    }
  };

  const handleSettle = (friend: FriendSummary) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      "Settle Balance",
      `Mark all open entries with ${friend.friend_name} as settled?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Settle",
          style: "default",
          onPress: async () => {
            await settleMutation.mutateAsync(friend.friend_name);
          },
        },
      ]
    );
  };

  const headerRight = (
    <PressableScale
      haptic
      onPress={() => router.push("/udhaar/add" as any)}
      style={[styles.addButton, { backgroundColor: colors.primary }]}
      accessibilityRole="button"
      accessibilityLabel="Add Udhaar Entry"
    >
      <Plus size={16} color={colors.onPrimary} />
      <Text style={[styles.addButtonText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>New</Text>
    </PressableScale>
  );

  const renderFriendCard = ({ item }: { item: FriendSummary }) => {
    const isOwed = item.net_balance > 0;
    const isDebt = item.net_balance < 0;
    const isSettled = item.net_balance === 0;
    const isExpanded = expandedFriend === item.friend_name;

    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View
              style={[
                styles.avatarCircle,
                {
                  backgroundColor: isOwed
                    ? colors.positive + "1C"
                    : isDebt
                    ? colors.negative + "1C"
                    : colors.surfaceElevated,
                },
              ]}
            >
              <Text
                style={[
                  styles.avatarInitial,
                  {
                    color: isOwed ? colors.positive : isDebt ? colors.negative : colors.textSecondary,
                    fontFamily: fonts.bold,
                  },
                ]}
              >
                {item.friend_name.charAt(0).toUpperCase()}
              </Text>
            </View>

            <View style={styles.friendDetails}>
              <Text style={[styles.friendName, { color: colors.text, fontFamily: fonts.bold }]}>
                {item.friend_name}
              </Text>
              <Text style={[styles.friendSub, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                {item.friend_phone ? `+91 ${item.friend_phone}` : `${item.open_entries_count} open items`}
              </Text>
            </View>
          </View>

          <View style={styles.amountCol}>
            <Text
              style={[
                styles.netAmount,
                {
                  color: isOwed ? colors.positive : isDebt ? colors.negative : colors.textSecondary,
                  fontFamily: fonts.extrabold,
                  fontVariant: ["tabular-nums"],
                },
              ]}
            >
              {isSettled
                ? "Settled"
                : `${isOwed ? "+" : "−"}${formatMoney(Math.abs(item.net_balance))}`}
            </Text>
            <View style={styles.directionPill}>
              {isOwed ? (
                <ArrowDownLeft size={11} color={colors.positive} />
              ) : isDebt ? (
                <ArrowUpRight size={11} color={colors.negative} />
              ) : null}
              <Text
                style={[
                  styles.amountStatus,
                  {
                    color: isOwed ? colors.positive : isDebt ? colors.negative : colors.textSecondary,
                    fontFamily: fonts.bold,
                  },
                ]}
              >
                {isOwed ? "Owes you" : isDebt ? "You owe" : "All clear"}
              </Text>
            </View>
          </View>
        </View>

        {/* Distinct View History link vs Settle actions */}
        <View style={[styles.historyToggleRow, { borderTopColor: colors.border }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: isExpanded }}
            accessibilityLabel={`${isExpanded ? "Hide" : "View"} ${item.friend_name} history`}
            onPress={() => {
              Haptics.selectionAsync();
              setExpandedFriend(isExpanded ? null : item.friend_name);
            }}
            style={[styles.historyLink, { backgroundColor: colors.surfaceElevated }]}
          >
            <History size={14} color={colors.textSecondary} />
            <Text style={[styles.historyLinkText, { color: colors.text, fontFamily: fonts.semibold }]}>
              History ({item.entries.length})
            </Text>
            {isExpanded ? (
              <ChevronUp size={14} color={colors.textSecondary} />
            ) : (
              <ChevronDown size={14} color={colors.textSecondary} />
            )}
          </Pressable>

          {!isSettled ? (
            <PressableScale
              haptic
              onPress={() => handleSettle(item)}
              accessibilityRole="button"
              accessibilityLabel={`Settle debt with ${item.friend_name}`}
              style={[styles.settleBtn, { backgroundColor: colors.primary }]}
            >
              <CheckCircle2 size={14} color={colors.onPrimary} />
              <Text style={[styles.settleBtnText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
                Settle
              </Text>
            </PressableScale>
          ) : null}
        </View>

        {isExpanded ? (
          <View style={[styles.historyList, { backgroundColor: colors.surfaceElevated }]}>
            {item.entries.map((entry) => (
              <View key={entry.id} style={styles.historyEntryRow}>
                <View style={styles.historyEntryLeft}>
                  <Text style={[styles.historyEntryTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                    {entry.direction === "gave" ? "Lent (Owes you)" : "Borrowed (You owe)"}
                  </Text>
                  <Text style={[styles.historyEntryMeta, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                    {formatRelativeDate(entry.entry_date)}
                    {entry.note ? ` · ${entry.note}` : ""}
                    {entry.status === "settled" ? " · Settled" : ""}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.historyEntryAmount,
                    {
                      color: entry.direction === "gave" ? colors.positive : colors.negative,
                      fontFamily: fonts.bold,
                      fontVariant: ["tabular-nums"],
                    },
                  ]}
                >
                  {entry.direction === "gave" ? "+" : "−"}
                  {formatMoney(entry.amount)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Reminder & QR Buttons when owed */}
        {!isSettled && isOwed ? (
          <View style={styles.actionsRow}>
            <PressableScale
              haptic
              onPress={() => handleRemind(item)}
              style={[
                styles.actionButton,
                { backgroundColor: colors.positive + "18", borderColor: colors.positive + "40" },
              ]}
            >
              <MessageCircle size={15} color={colors.positive} />
              <Text style={[styles.actionButtonText, { color: colors.positive, fontFamily: fonts.bold }]}>
                WhatsApp
              </Text>
            </PressableScale>

            <PressableScale
              haptic
              onPress={() => setSelectedFriendForQr(item)}
              style={[
                styles.actionButton,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <QrCode size={15} color={colors.text} />
              <Text style={[styles.actionButtonText, { color: colors.text, fontFamily: fonts.bold }]}>
                Show QR
              </Text>
            </PressableScale>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <Screen
      title="Udhaar Ledgers"
      subtitle="Track loans, shared expenses, and friendly reminders"
      headerRight={headerRight}
      contentStyle={styles.content}
    >
      {isLoading || !overview ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <>
          {/* Summary Hero Card */}
          <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.heroTopRow}>
              <View>
                <Text style={[styles.heroSub, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  Overall Net Position
                </Text>
                <Text
                  style={[
                    styles.heroNet,
                    {
                      color:
                        overview.net_position > 0
                          ? colors.positive
                          : overview.net_position < 0
                          ? colors.negative
                          : colors.text,
                      fontFamily: fonts.extrabold,
                      fontVariant: ["tabular-nums"],
                    },
                  ]}
                >
                  {overview.net_position === 0
                    ? "₹0"
                    : `${overview.net_position > 0 ? "+" : "−"}${formatMoney(Math.abs(overview.net_position))}`}
                </Text>
              </View>

              <View
                style={[
                  styles.netBadge,
                  {
                    backgroundColor:
                      overview.net_position > 0
                        ? colors.positive + "1C"
                        : overview.net_position < 0
                        ? colors.negative + "1C"
                        : colors.surfaceElevated,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.netBadgeText,
                    {
                      color:
                        overview.net_position > 0
                          ? colors.positive
                          : overview.net_position < 0
                          ? colors.negative
                          : colors.textSecondary,
                      fontFamily: fonts.bold,
                    },
                  ]}
                >
                  {overview.net_position > 0
                    ? "You Get Back"
                    : overview.net_position < 0
                    ? "You Need to Pay"
                    : "Even Balance"}
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.dualStatsRow}>
              <View style={styles.statCol}>
                <View style={styles.statLabelRow}>
                  <ArrowDownLeft size={14} color={colors.positive} />
                  <Text style={[styles.statLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    You are owed
                  </Text>
                </View>
                <Text style={[styles.statValue, { color: colors.positive, fontFamily: fonts.bold }]}>
                  {formatMoney(overview.total_receivable)}
                </Text>
              </View>

              <View style={[styles.verticalDivider, { backgroundColor: colors.border }]} />

              <View style={styles.statCol}>
                <View style={styles.statLabelRow}>
                  <ArrowUpRight size={14} color={colors.negative} />
                  <Text style={[styles.statLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    You owe
                  </Text>
                </View>
                <Text style={[styles.statValue, { color: colors.negative, fontFamily: fonts.bold }]}>
                  {formatMoney(overview.total_payable)}
                </Text>
              </View>
            </View>
          </View>

          {/* Friends List */}
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            Friends ({overview.friends.length})
          </Text>

          {overview.friends.length === 0 ? (
            <EmptyState
              Icon={HandCoins}
              title="No active udhaar"
              body="Track loans and shared bills with friends, then send friendly 1-tap WhatsApp reminders."
            />
          ) : (
            <FlatList
              data={overview.friends}
              keyExtractor={(item) => item.friend_name}
              renderItem={renderFriendCard}
              scrollEnabled={false}
              contentContainerStyle={{ gap: 12 }}
            />
          )}
        </>
      )}

      {selectedFriendForQr ? (
        <UpiQrModal
          visible={!!selectedFriendForQr}
          onClose={() => setSelectedFriendForQr(null)}
          friendName={selectedFriendForQr.friend_name}
          friendPhone={selectedFriendForQr.friend_phone}
          amountPaise={selectedFriendForQr.net_balance}
          note={selectedFriendForQr.entries.find((e) => e.status === "open")?.note}
          upiId={upiId}
          payeeName={payeeName}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  addButtonText: {
    fontSize: 13,
  },
  directionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  historyToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  historyLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    minHeight: 38,
    borderRadius: 10,
  },
  historyLinkText: {
    fontSize: 12,
  },
  settleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: 10,
  },
  settleBtnText: {
    fontSize: 12,
  },
  historyList: {
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  historyEntryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  historyEntryLeft: {
    flex: 1,
    gap: 2,
  },
  historyEntryTitle: {
    fontSize: 12,
  },
  historyEntryMeta: {
    fontSize: 11,
  },
  historyEntryAmount: {
    fontSize: 13,
  },

  heroCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroSub: {
    fontSize: 12,
  },
  heroNet: {
    fontSize: 32,
    letterSpacing: -0.5,
    marginTop: 2,
  },
  netBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  netBadgeText: {
    fontSize: 11,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  dualStatsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statCol: {
    flex: 1,
    gap: 4,
  },
  statLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statLabel: {
    fontSize: 11,
  },
  statValue: {
    fontSize: 17,
  },
  verticalDivider: {
    width: StyleSheet.hairlineWidth,
    height: 36,
    marginHorizontal: 16,
  },

  sectionTitle: {
    fontSize: 16,
    marginTop: 6,
  },

  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontSize: 17,
  },
  friendDetails: {
    flex: 1,
    gap: 2,
  },
  friendName: {
    fontSize: 15,
  },
  friendSub: {
    fontSize: 12,
  },
  amountCol: {
    alignItems: "flex-end",
    gap: 2,
  },
  netAmount: {
    fontSize: 16,
  },
  amountStatus: {
    fontSize: 11,
  },

  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionButtonText: {
    fontSize: 12,
  },
});

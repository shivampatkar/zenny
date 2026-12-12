import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ChevronLeft,
  CreditCard,
  Plus,
  Shield,
  Target,
  Trash2,
} from "lucide-react-native";
import { useTheme } from "@/theme";
import { PressableScale } from "@/components/PressableScale";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useDeleteReserve, useReserves } from "@/features/reserves/hooks";
import { Reserve, ReserveKind } from "@/features/reserves/types";
import { formatMoney } from "@/lib/money";

type TabKind = "all" | ReserveKind;

const TAB_OPTIONS: { id: TabKind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "emi", label: "EMIs" },
  { id: "goal", label: "Goals" },
  { id: "emergency", label: "Emergency" },
];

export default function ReservesScreen() {
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  const { data: reserves, isLoading } = useReserves();
  const deleteMutation = useDeleteReserve();
  const [selectedTab, setSelectedTab] = useState<TabKind>("all");

  const filteredReserves = (reserves ?? []).filter((r) => {
    if (selectedTab === "all") return true;
    return r.kind === selectedTab;
  });

  const handleDelete = (reserve: Reserve) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      "Delete Reserve",
      `Are you sure you want to remove "${reserve.name}"? This will release its held balance from your spendable calculation.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteMutation.mutateAsync(reserve.id);
          },
        },
      ]
    );
  };

  const renderReserveItem = ({ item }: { item: Reserve }) => {
    const isGoal = item.kind === "goal";
    const isEmi = item.kind === "emi";
    const isEmergency = item.kind === "emergency";

    const target = item.target_amount ?? 0;
    const saved = item.saved_amount;
    const progress = target > 0 ? Math.min(1, saved / target) : 0;
    const pct = Math.round(progress * 100);

    return (
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View
              style={[
                styles.kindIconBox,
                {
                  backgroundColor: isEmi
                    ? colors.primary + "1C"
                    : isGoal
                    ? colors.warning + "1C"
                    : colors.positive + "1C",
                },
              ]}
            >
              {isEmi ? (
                <CreditCard size={18} color={colors.primary} />
              ) : isGoal ? (
                <Target size={18} color={colors.warning} />
              ) : (
                <Shield size={18} color={colors.positive} />
              )}
            </View>
            <View style={styles.cardHeaderTitles}>
              <Text style={[styles.cardTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                {item.name}
              </Text>
              <Text style={[styles.cardSubtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                {isEmi
                  ? `Due on ${item.due_day ?? 1}th of every month`
                  : isGoal && item.target_date
                  ? `Target: ${new Date(item.target_date).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`
                  : "Continuous emergency cushion"}
              </Text>
            </View>
          </View>

          <PressableScale
            haptic
            onPress={() => handleDelete(item)}
            style={styles.deleteButton}
            accessibilityLabel={`Delete ${item.name}`}
          >
            <Trash2 size={16} color={colors.negative} />
          </PressableScale>
        </View>

        {/* Amount details */}
        <View style={styles.amountRow}>
          <View>
            <Text style={[styles.amountLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Monthly Hold
            </Text>
            <Text style={[styles.amountValue, { color: colors.text, fontFamily: fonts.bold }]}>
              {formatMoney(item.monthly_amount ?? 0)}/mo
            </Text>
          </View>

          {isGoal || isEmergency ? (
            <View style={styles.amountRight}>
              <Text style={[styles.amountLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                Saved so far
              </Text>
              <Text style={[styles.amountValue, { color: colors.positive, fontFamily: fonts.bold }]}>
                {formatMoney(saved)}
                {target > 0 ? ` of ${formatMoney(target)}` : ""}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Progress bar for Goals & Emergency with target */}
        {target > 0 ? (
          <View style={styles.progressContainer}>
            <View style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${pct}%`,
                    backgroundColor: isGoal ? colors.warning : colors.positive,
                  },
                ]}
              />
            </View>
            <Text style={[styles.progressText, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              {pct}% reached
            </Text>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <View style={styles.headerLeft}>
          <PressableScale
            haptic
            onPress={() => router.back()}
            style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <ChevronLeft size={20} color={colors.text} />
          </PressableScale>
          <Text style={[styles.headerTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            Reserves & EMIs
          </Text>
        </View>

        <PressableScale
          haptic
          onPress={() => router.push("/reserves/add" as any)}
          style={[styles.addButton, { backgroundColor: colors.primary }]}
        >
          <Plus size={16} color="#FFFFFF" />
          <Text style={[styles.addButtonText, { fontFamily: fonts.bold }]}>New</Text>
        </PressableScale>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        <SegmentedControl
          options={TAB_OPTIONS}
          value={selectedTab}
          onChange={setSelectedTab}
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredReserves}
          keyExtractor={(item) => item.id}
          renderItem={renderReserveItem}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 40 }]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                No reserves found
              </Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                Add EMIs or savings goals to protect your money before spending.
              </Text>
            </View>
          }
        />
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
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    letterSpacing: -0.3,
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
    color: "#FFFFFF",
    fontSize: 13,
  },
  tabsContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  listContent: {
    paddingHorizontal: 20,
    gap: 14,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  kindIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cardHeaderTitles: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontSize: 15,
  },
  cardSubtitle: {
    fontSize: 11,
  },
  deleteButton: {
    padding: 6,
  },

  amountRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  amountLabel: {
    fontSize: 11,
  },
  amountValue: {
    fontSize: 15,
    marginTop: 2,
  },
  amountRight: {
    alignItems: "flex-end",
  },

  progressContainer: {
    gap: 6,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  progressText: {
    fontSize: 10,
    alignSelf: "flex-end",
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: "center",
    paddingHorizontal: 30,
  },
});

import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { Inbox, Zap, ShieldAlert, ChevronRight } from "lucide-react-native";
import { Screen } from "@/components/Screen";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/theme";
import {
  usePendingTransactions,
  useCapturePermissions,
} from "@/features/capture/hooks";
import { PendingTransactionCard } from "@/features/capture/components/PendingTransactionCard";
import { SimulatorModal } from "@/features/capture/components/SimulatorModal";
import { CategoryPickerSheet } from "@/features/categories/components/CategoryPickerSheet";
import { useTabBarClearance } from "@/components/AppTabBar";

export default function InboxScreen() {
  const { colors, fonts } = useTheme();
  const bottomPadding = useTabBarClearance();
  const [simulatorVisible, setSimulatorVisible] = useState(false);
  const [categoryPickerTargetId, setCategoryPickerTargetId] = useState<string | null>(null);

  const {
    pendingTransactions,
    pendingCount,
    isLoading,
    isRefetching,
    refetch,
    approvePending,
    refreshAfterApprove,
    dismissPending,
    updateCategory,
  } = usePendingTransactions();

  const { status, openListenerSettings } = useCapturePermissions();

  const handlePickCategory = (id: string) => {
    setCategoryPickerTargetId(id);
  };

  const selectedTxn = pendingTransactions.find((t) => t.id === categoryPickerTargetId);

  return (
    <Screen
      title="Pending Inbox"
      subtitle={
        pendingCount > 0
          ? `${pendingCount} bank ${pendingCount === 1 ? "transaction" : "transactions"} to review`
          : "Review auto-captured bank debits"
      }
      headerRight={
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setSimulatorVisible(true)}
          style={[styles.simHeaderBtn, { backgroundColor: colors.primary + "1A" }]}
        >
          <Zap size={14} color={colors.primary} />
          <Text style={[styles.simHeaderBtnText, { color: colors.primary, fontFamily: fonts.semibold }]}>
            Simulate
          </Text>
        </TouchableOpacity>
      }
    >
      {/* Permission Reminder Banner if Notification Access is not yet authorized */}
      {!status.hasNotificationListenerPermission ? (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={openListenerSettings}
          style={[
            styles.permissionBanner,
            { backgroundColor: colors.negative + "15", borderColor: colors.negative + "30" },
          ]}
        >
          <ShieldAlert size={18} color={colors.negative} />
          <View style={styles.bannerInfo}>
            <Text style={[styles.bannerTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
              Enable Kotak Auto-Capture
            </Text>
            <Text style={[styles.bannerSubtitle, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
              Tap to allow Notification Access in Android Settings
            </Text>
          </View>
          <ChevronRight size={16} color={colors.textSecondary} />
        </TouchableOpacity>
      ) : null}

      {/* Pending Items List */}
      <FlatList
        data={pendingTransactions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PendingTransactionCard
            transaction={item}
            onApprove={(id, catId) =>
              approvePending({ id, categoryId: catId, deferRefresh: true })
            }
            onApprovedExit={() => refreshAfterApprove()}
            onDismiss={(id) => dismissPending(id)}
            onPickCategory={handlePickCategory}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: bottomPadding },
          pendingTransactions.length === 0 && styles.emptyList,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching || isLoading}
            onRefresh={refetch}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <EmptyState
              Icon={Inbox}
              title="All caught up"
              body="When Kotak Bank UPI SMS or Kotak811 app notifications arrive, they appear here for 1-tap swipe approval."
            />
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setSimulatorVisible(true)}
              style={[styles.emptySimulateBtn, { backgroundColor: colors.primary }]}
            >
              <Zap size={16} color={colors.onPrimary} />
              <Text style={[styles.emptySimulateText, { color: colors.onPrimary, fontFamily: fonts.semibold }]}>
                Simulate Test Payment
              </Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Category Picker Sheet */}
      {selectedTxn ? (
        <CategoryPickerSheet
          visible={Boolean(categoryPickerTargetId)}
          selectedCategoryId={selectedTxn.category_id || undefined}
          onSelectCategory={(cat) => {
            if (categoryPickerTargetId) {
              updateCategory({ id: categoryPickerTargetId, categoryId: cat.id });
            }
            setCategoryPickerTargetId(null);
          }}
          onClose={() => setCategoryPickerTargetId(null)}
        />
      ) : null}

      {/* Simulator Modal */}
      <SimulatorModal
        visible={simulatorVisible}
        onClose={() => setSimulatorVisible(false)}
        onSimulated={refetch}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  simHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  simHeaderBtnText: {
    fontSize: 12,
  },
  permissionBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  bannerInfo: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13.5,
  },
  bannerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  listContent: {
    paddingTop: 8,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: "center",
  },
  emptyWrap: {
    alignItems: "center",
  },
  emptySimulateBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  emptySimulateText: {
    fontSize: 14,
  },
});

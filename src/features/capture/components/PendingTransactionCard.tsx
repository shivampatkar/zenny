import React, { useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Swipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import Reanimated, {
  Easing,
  type SharedValue,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  Bell,
  Check,
  ChevronRight,
  Landmark,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Tag,
  X,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { Transaction } from "@/features/transactions/types";
import { formatMoney } from "@/lib/money";
import { useCategories } from "@/features/categories/hooks";
import { CategoryIcon } from "@/features/categories/components/CategoryIcon";

function SwipeIcon({ progress, children }: { progress: SharedValue<number>; children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: reduceMotion ? 1 : 0.6 + Math.min(1, Math.max(0, progress.get())) * 0.48 }],
  }));
  return <Reanimated.View style={style}>{children}</Reanimated.View>;
}

interface PendingTransactionCardProps {
  transaction: Transaction;
  onApprove: (id: string, categoryId?: string | null) => Promise<unknown> | void;
  onApprovedExit?: (id: string) => void;
  onDismiss: (id: string) => Promise<unknown> | void;
  onPickCategory: (id: string) => void;
  accountName?: string;
}

export const PendingTransactionCard: React.FC<PendingTransactionCardProps> = ({
  transaction,
  onApprove,
  onApprovedExit,
  onDismiss,
  onPickCategory,
  accountName = "Kotak Bank",
}) => {
  const categoryList = useCategories();
  const { colors, fonts } = useTheme();
  const reduceMotion = useReducedMotion();
  const swipeableRef = useRef<SwipeableMethods>(null);
  const approvingLockRef = useRef(false);

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const slideX = useSharedValue(0);
  const opacity = useSharedValue(1);
  const rowHeight = useSharedValue(0);
  const collapse = useSharedValue(0);
  const bottomGap = useSharedValue(12);

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    maxHeight: collapse.get() > 0 ? rowHeight.get() * (1 - collapse.get()) : undefined,
    marginBottom: bottomGap.get(),
    transform: [{ translateX: slideX.get() }],
    overflow: "hidden",
  }));

  const isMerged =
    transaction.sources.includes("sms") && transaction.sources.includes("app");
  const isSmsOnly = transaction.sources.includes("sms") && !isMerged;
  const category = categoryList.find((c) => c.id === transaction.category_id);

  const finishExit = () => {
    onApprovedExit?.(transaction.id);
  };

  const triggerApprove = async () => {
    if (approvingLockRef.current || isSaving) return;
    approvingLockRef.current = true;
    setIsSaving(true);
    setErrorMsg(null);

    try {
      await onApprove(transaction.id, transaction.category_id);
      if (reduceMotion) {
        finishExit();
        return;
      }
      const timing = { duration: 200, easing: Easing.out(Easing.cubic) };
      slideX.set(withTiming(360, timing));
      opacity.set(withTiming(0, timing));
      bottomGap.set(withTiming(0, timing));
      collapse.set(
        withTiming(1, timing, (finished) => {
          if (finished) {
            runOnJS(finishExit)();
          }
        })
      );
    } catch {
      approvingLockRef.current = false;
      setIsSaving(false);
      swipeableRef.current?.close();
      const msg = "Couldn’t approve. Tap Retry.";
      setErrorMsg(msg);
      AccessibilityInfo.announceForAccessibility(msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleDismiss = async () => {
    if (approvingLockRef.current || isSaving) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await onDismiss(transaction.id);
    } catch {
      swipeableRef.current?.close();
      setErrorMsg("Couldn’t dismiss. Try again.");
    }
  };

  const renderLeftActions = (progress: SharedValue<number>) => {
    return (
      <View style={[styles.leftSwipeAction, { backgroundColor: colors.primary }]}>
        <SwipeIcon progress={progress}>
          <Check size={24} color={colors.onPrimary} strokeWidth={2.8} />
        </SwipeIcon>
        <Text style={[styles.swipeActionText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
          Approve
        </Text>
      </View>
    );
  };

  const renderRightActions = (progress: SharedValue<number>) => {
    return (
      <View style={[styles.rightSwipeAction, { backgroundColor: colors.negative }]}>
        <SwipeIcon progress={progress}>
          <X size={24} color="#FFFFFF" strokeWidth={2.8} />
        </SwipeIcon>
        <Text style={[styles.swipeActionText, { color: "#FFFFFF", fontFamily: fonts.bold }]}>
          Dismiss
        </Text>
      </View>
    );
  };

  const handleSwipeOpen = (direction: "left" | "right") => {
    if (direction === "right") {
      void triggerApprove();
    } else {
      void handleDismiss();
    }
  };

  return (
    <Reanimated.View
      onLayout={({ nativeEvent }) => {
        if (!approvingLockRef.current) rowHeight.set(nativeEvent.layout.height);
      }}
      style={[styles.outerWrap, containerAnimatedStyle]}
    >
      <Swipeable
        ref={swipeableRef}
        enabled={!isSaving}
        friction={2}
        leftThreshold={50}
        rightThreshold={50}
        renderLeftActions={renderLeftActions}
        renderRightActions={renderRightActions}
        onSwipeableOpen={handleSwipeOpen}
        containerStyle={styles.swipeContainer}
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: errorMsg ? colors.negative + "55" : colors.border,
            },
          ]}
        >
          {/* Merchant & Amount First */}
          <View style={styles.topRow}>
            <View style={styles.merchantCol}>
              <Text
                numberOfLines={1}
                style={[styles.merchantText, { color: colors.text, fontFamily: fonts.bold }]}
              >
                {transaction.merchant || "Unknown Merchant"}
              </Text>
              <View style={styles.accountRow}>
                <Landmark size={12} color={colors.textSecondary} />
                <Text
                  numberOfLines={1}
                  style={[styles.accountText, { color: colors.textSecondary, fontFamily: fonts.medium }]}
                >
                  {accountName}
                  {transaction.upi_ref ? ` · UPI ${transaction.upi_ref}` : ""}
                </Text>
              </View>
            </View>

            <View style={styles.amountCol}>
              <Text
                style={[
                  styles.amountText,
                  { color: colors.text, fontFamily: fonts.extrabold, fontVariant: ["tabular-nums"] },
                ]}
              >
                −{formatMoney(transaction.amount)}
              </Text>
              {isMerged ? (
                <View
                  style={[
                    styles.sourceBadge,
                    { backgroundColor: colors.positive + "18", borderColor: colors.positive + "44" },
                  ]}
                >
                  <Sparkles size={10} color={colors.positive} />
                  <Text style={[styles.sourceBadgeText, { color: colors.positive, fontFamily: fonts.bold }]}>
                    Merged
                  </Text>
                </View>
              ) : isSmsOnly ? (
                <View
                  style={[
                    styles.sourceBadge,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                  ]}
                >
                  <MessageSquare size={10} color={colors.textSecondary} />
                  <Text style={[styles.sourceBadgeText, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    SMS
                  </Text>
                </View>
              ) : (
                <View
                  style={[
                    styles.sourceBadge,
                    { backgroundColor: colors.primary + "18", borderColor: colors.primary + "40" },
                  ]}
                >
                  <Bell size={10} color={colors.primary} />
                  <Text style={[styles.sourceBadgeText, { color: colors.primary, fontFamily: fonts.medium }]}>
                    Kotak811
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Proposed Category Beneath Merchant & Amount */}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Proposed category: ${category ? category.name : "Select category"}. Tap to change`}
            activeOpacity={0.75}
            disabled={isSaving}
            onPress={() => onPickCategory(transaction.id)}
            style={[
              styles.categoryChip,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: category ? colors.border : colors.primary + "44",
              },
            ]}
          >
            {category ? (
              <CategoryIcon name={category.icon} color={category.color} size={24} iconSize={13} />
            ) : (
              <Tag size={14} color={colors.primary} />
            )}
            <Text
              numberOfLines={1}
              style={[
                styles.categoryChipText,
                {
                  color: category ? colors.text : colors.primary,
                  fontFamily: fonts.semibold,
                },
              ]}
            >
              {category ? category.name : "Choose category"}
            </Text>
            <ChevronRight size={14} color={colors.textSecondary} />
          </TouchableOpacity>

          {/* Inline Retry Error Banner */}
          {errorMsg ? (
            <View
              accessibilityRole="alert"
              style={[
                styles.errorRow,
                { backgroundColor: colors.negative + "14", borderColor: colors.negative + "40" },
              ]}
            >
              <Text style={[styles.errorText, { color: colors.negative, fontFamily: fonts.medium }]}>
                {errorMsg}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Retry approval"
                onPress={() => void triggerApprove()}
                style={styles.retryLink}
              >
                <RotateCcw size={13} color={colors.negative} />
                <Text style={[styles.retryText, { color: colors.negative, fontFamily: fonts.bold }]}>
                  Retry
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Accessible Dismiss & Approve Controls */}
          <View style={[styles.actionsRow, { borderTopColor: colors.border }]}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Dismiss ${transaction.merchant || "transaction"}`}
              activeOpacity={0.75}
              disabled={isSaving}
              onPress={() => void handleDismiss()}
              style={[styles.dismissBtn, { borderColor: colors.border }]}
            >
              <X size={15} color={colors.textSecondary} />
              <Text style={[styles.dismissBtnText, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
                Dismiss
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Approve ${transaction.merchant || "transaction"}`}
              activeOpacity={0.85}
              disabled={isSaving}
              onPress={() => void triggerApprove()}
              style={[
                styles.approveBtn,
                { backgroundColor: colors.primary, opacity: isSaving ? 0.7 : 1 },
              ]}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Check size={16} color={colors.onPrimary} strokeWidth={2.6} />
              )}
              <Text style={[styles.approveBtnText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
                {isSaving ? "Approving…" : "Approve"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Swipeable>
    </Reanimated.View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    marginHorizontal: 16,
  },
  swipeContainer: {
    borderRadius: 20,
    overflow: "hidden",
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  merchantCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  merchantText: {
    fontSize: 16,
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  accountText: {
    fontSize: 12,
    flexShrink: 1,
  },
  amountCol: {
    alignItems: "flex-end",
    gap: 4,
  },
  amountText: {
    fontSize: 19,
  },
  sourceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sourceBadgeText: {
    fontSize: 10,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    paddingHorizontal: 10,
    minHeight: 38,
    borderRadius: 12,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 13,
    maxWidth: 180,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    flex: 1,
  },
  retryLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 32,
    paddingHorizontal: 6,
  },
  retryText: {
    fontSize: 12,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 10,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  dismissBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  dismissBtnText: {
    fontSize: 13,
  },
  approveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 18,
    minHeight: 44,
    borderRadius: 12,
  },
  approveBtnText: {
    fontSize: 13,
  },
  leftSwipeAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 24,
    borderRadius: 20,
    gap: 8,
  },
  rightSwipeAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingRight: 24,
    borderRadius: 20,
    gap: 8,
  },
  swipeActionText: {
    fontSize: 14,
  },
});

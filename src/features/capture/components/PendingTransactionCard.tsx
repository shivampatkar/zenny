import React, { useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from "react-native";
import Swipeable from "react-native-gesture-handler/Swipeable";
import {
  Check,
  X,
  Sparkles,
  MessageSquare,
  Bell,
  Landmark,
  Tag,
  ChevronRight,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { Transaction } from "@/features/transactions/types";
import { formatMoney } from "@/lib/money";
import { useCategories } from "@/features/categories/hooks";
import { CategoryIcon } from "@/features/categories/components/CategoryIcon";

interface PendingTransactionCardProps {
  transaction: Transaction;
  onApprove: (id: string, categoryId?: string | null) => void;
  onDismiss: (id: string) => void;
  onPickCategory: (id: string) => void;
  accountName?: string;
}

export const PendingTransactionCard: React.FC<PendingTransactionCardProps> = ({
  transaction,
  onApprove,
  onDismiss,
  onPickCategory,
  accountName = "Kotak Bank",
}) => {
  const categoryList = useCategories();
  const { colors, fonts } = useTheme();
  const swipeableRef = useRef<Swipeable>(null);

  const isMerged =
    transaction.sources.includes("sms") && transaction.sources.includes("app");
  const isSmsOnly = transaction.sources.includes("sms") && !isMerged;

  const category = categoryList.find(
    (c) => c.id === transaction.category_id
  );

  const renderLeftActions = (
    _progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>
  ) => {
    const scale = dragX.interpolate({
      inputRange: [0, 80],
      outputRange: [0.5, 1.1],
      extrapolate: "clamp",
    });

    return (
      <View style={[styles.leftSwipeAction, { backgroundColor: colors.positive }]}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <Check size={28} color="#FFFFFF" strokeWidth={2.8} />
        </Animated.View>
        <Text style={[styles.swipeActionText, { fontFamily: fonts.bold }]}>
          Approve
        </Text>
      </View>
    );
  };

  const renderRightActions = (
    _progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>
  ) => {
    const scale = dragX.interpolate({
      inputRange: [-80, 0],
      outputRange: [1.1, 0.5],
      extrapolate: "clamp",
    });

    return (
      <View style={[styles.rightSwipeAction, { backgroundColor: colors.negative }]}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <X size={28} color="#FFFFFF" strokeWidth={2.8} />
        </Animated.View>
        <Text style={[styles.swipeActionText, { fontFamily: fonts.bold }]}>
          Dismiss
        </Text>
      </View>
    );
  };

  const handleSwipeOpen = (direction: "left" | "right") => {
    if (direction === "left") {
      // Swiped right (revealed left actions -> Approve)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onApprove(transaction.id, transaction.category_id);
    } else {
      // Swiped left (revealed right actions -> Dismiss)
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onDismiss(transaction.id);
    }
  };

  return (
    <Swipeable
      ref={swipeableRef}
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
            borderColor: colors.border,
          },
        ]}
      >
        {/* Top Row: Merchant & Source Pill */}
        <View style={styles.headerRow}>
          <View style={styles.merchantInfo}>
            <Text
              numberOfLines={1}
              style={[
                styles.merchantText,
                { color: colors.text, fontFamily: fonts.semibold },
              ]}
            >
              {transaction.merchant || "Unknown Merchant"}
            </Text>
            <View style={styles.accountRow}>
              <Landmark size={12} color={colors.textSecondary} />
              <Text
                style={[
                  styles.accountText,
                  { color: colors.textSecondary, fontFamily: fonts.regular },
                ]}
              >
                {accountName}
              </Text>
              {transaction.upi_ref ? (
                <>
                  <Text style={{ color: colors.border }}>•</Text>
                  <Text
                    style={[
                      styles.upiText,
                      { color: colors.textSecondary, fontFamily: fonts.regular },
                    ]}
                  >
                    UPI: {transaction.upi_ref}
                  </Text>
                </>
              ) : null}
            </View>
          </View>

          {/* Source Badge */}
          {isMerged ? (
            <View
              style={[
                styles.sourceBadge,
                { backgroundColor: colors.positive + "1A", borderColor: colors.positive + "40" },
              ]}
            >
              <Sparkles size={11} color={colors.positive} />
              <Text
                style={[
                  styles.sourceBadgeText,
                  { color: colors.positive, fontFamily: fonts.semibold },
                ]}
              >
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
              <MessageSquare size={11} color={colors.textSecondary} />
              <Text
                style={[
                  styles.sourceBadgeText,
                  { color: colors.textSecondary, fontFamily: fonts.medium },
                ]}
              >
                SMS
              </Text>
            </View>
          ) : (
            <View
              style={[
                styles.sourceBadge,
                { backgroundColor: colors.primary + "1A", borderColor: colors.primary + "40" },
              ]}
            >
              <Bell size={11} color={colors.primary} />
              <Text
                style={[
                  styles.sourceBadgeText,
                  { color: colors.primary, fontFamily: fonts.medium },
                ]}
              >
                Kotak811
              </Text>
            </View>
          )}
        </View>

        {/* Middle: Amount & Category Suggestion */}
        <View style={styles.amountCategoryRow}>
          <Text
            style={[
              styles.amountText,
              { color: colors.text, fontFamily: fonts.bold },
            ]}
          >
            {formatMoney(transaction.amount)}
          </Text>

          {/* Interactive Category Selector Chip */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => onPickCategory(transaction.id)}
            style={[
              styles.categoryChip,
              {
                backgroundColor: category ? colors.surfaceElevated : colors.primary + "15",
                borderColor: category ? colors.border : colors.primary + "40",
              },
            ]}
          >
            {category ? (
              <CategoryIcon name={category.icon} color={category.color} size={22} iconSize={12} />
            ) : (
              <Tag size={13} color={colors.primary} />
            )}
            <Text
              style={[
                styles.categoryChipText,
                {
                  color: category ? colors.text : colors.primary,
                  fontFamily: fonts.medium,
                },
              ]}
            >
              {category ? category.name : "Select category"}
            </Text>
            <ChevronRight size={14} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Action Buttons Row (For 1-tap tap accessibility) */}
        <View style={[styles.actionsRow, { borderTopColor: colors.border }]}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => onDismiss(transaction.id)}
            style={[styles.dismissBtn, { borderColor: colors.border }]}
          >
            <X size={15} color={colors.textSecondary} />
            <Text
              style={[
                styles.dismissBtnText,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              Ignore
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onApprove(transaction.id, transaction.category_id)}
            style={[styles.approveBtn, { backgroundColor: colors.positive }]}
          >
            <Check size={16} color="#FFFFFF" strokeWidth={2.6} />
            <Text
              style={[
                styles.approveBtnText,
                { fontFamily: fonts.semibold },
              ]}
            >
              Approve
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Swipeable>
  );
};

const styles = StyleSheet.create({
  swipeContainer: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 20,
    overflow: "hidden",
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  merchantInfo: {
    flex: 1,
    marginRight: 10,
  },
  merchantText: {
    fontSize: 17,
    letterSpacing: -0.3,
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
  },
  accountText: {
    fontSize: 12,
  },
  upiText: {
    fontSize: 11,
  },
  sourceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  sourceBadgeText: {
    fontSize: 11,
  },
  amountCategoryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  amountText: {
    fontSize: 22,
    letterSpacing: -0.5,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
  },
  categoryChipText: {
    fontSize: 12.5,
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
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  dismissBtnText: {
    fontSize: 13,
  },
  approveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 14,
  },
  approveBtnText: {
    color: "#FFFFFF",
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
    color: "#FFFFFF",
    fontSize: 15,
  },
});

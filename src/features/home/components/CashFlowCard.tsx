import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { formatMoney } from "@/lib/money";
import { ArrowDownLeft, ArrowUpRight, TrendingUp } from "lucide-react-native";

export type CashFlowPeriod = "today" | "week" | "month";

interface CashFlowData {
  incomePaise: number;
  expensePaise: number;
}

export const CashFlowCard: React.FC = () => {
  const { colors, fonts } = useTheme() as any;
  const [period, setPeriod] = useState<CashFlowPeriod>("month");

  // Sample data reflecting active period
  const dataByPeriod: Record<CashFlowPeriod, CashFlowData> = {
    today: {
      incomePaise: 0,
      expensePaise: 45000, // ₹450
    },
    week: {
      incomePaise: 500000, // ₹5,000
      expensePaise: 284000, // ₹2,840
    },
    month: {
      incomePaise: 7500000, // ₹75,000
      expensePaise: 3825000, // ₹38,250
    },
  };

  const current = dataByPeriod[period];
  const netPaise = current.incomePaise - current.expensePaise;
  const isNetPositive = netPaise >= 0;

  // Compute proportion for visual bar (0 to 100%)
  const totalFlow = current.incomePaise + current.expensePaise;
  const expenseRatio = totalFlow > 0 ? (current.expensePaise / totalFlow) * 100 : 0;

  const handlePeriodChange = (p: CashFlowPeriod) => {
    Haptics.selectionAsync();
    setPeriod(p);
  };

  const periodLabels: { id: CashFlowPeriod; label: string }[] = [
    { id: "today", label: "Today" },
    { id: "week", label: "This Week" },
    { id: "month", label: "This Month" },
  ];

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {/* Header & Filter Row */}
      <View style={styles.topRow}>
        <View style={styles.titleGroup}>
          <TrendingUp size={16} color={colors.primary} />
          <Text style={[styles.cardTitle, { color: colors.text, fontFamily: fonts?.bold || "System" }]}>
            Cash Flow
          </Text>
        </View>

        <View style={[styles.pillsContainer, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          {periodLabels.map((p) => {
            const isSelected = period === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                style={[
                  styles.periodPill,
                  isSelected && { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
                onPress={() => handlePeriodChange(p.id)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.periodText,
                    {
                      color: isSelected ? colors.primary : colors.textSecondary,
                      fontFamily: isSelected ? fonts?.bold || "System" : fonts?.medium || "System",
                    },
                  ]}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Main Flow Numbers: In vs Out */}
      <View style={styles.metricsRow}>
        {/* Money In */}
        <View style={styles.metricItem}>
          <View style={styles.metricLabelRow}>
            <View style={[styles.arrowBox, { backgroundColor: "rgba(52, 211, 153, 0.15)" }]}>
              <ArrowDownLeft size={13} color={colors.positive} />
            </View>
            <Text style={[styles.metricLabel, { color: colors.textSecondary, fontFamily: fonts?.medium || "System" }]}>
              Money In
            </Text>
          </View>
          <Text
            style={[
              styles.metricValue,
              { color: colors.positive, fontFamily: fonts?.bold || "System" },
            ]}
          >
            {current.incomePaise > 0 ? `+${formatMoney(current.incomePaise)}` : "₹0"}
          </Text>
        </View>

        <View style={[styles.verticalDivider, { backgroundColor: colors.border }]} />

        {/* Money Out */}
        <View style={styles.metricItem}>
          <View style={styles.metricLabelRow}>
            <View style={[styles.arrowBox, { backgroundColor: "rgba(239, 68, 68, 0.15)" }]}>
              <ArrowUpRight size={13} color={colors.negative} />
            </View>
            <Text style={[styles.metricLabel, { color: colors.textSecondary, fontFamily: fonts?.medium || "System" }]}>
              Money Out
            </Text>
          </View>
          <Text
            style={[
              styles.metricValue,
              { color: colors.text, fontFamily: fonts?.bold || "System" },
            ]}
          >
            {current.expensePaise > 0 ? `−${formatMoney(current.expensePaise)}` : "₹0"}
          </Text>
        </View>

        <View style={[styles.verticalDivider, { backgroundColor: colors.border }]} />

        {/* Net Flow */}
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.textSecondary, fontFamily: fonts?.medium || "System" }]}>
            Net Saved
          </Text>
          <Text
            style={[
              styles.metricValue,
              {
                color: isNetPositive ? colors.positive : colors.negative,
                fontFamily: fonts?.bold || "System",
              },
            ]}
          >
            {isNetPositive ? `+${formatMoney(netPaise)}` : `−${formatMoney(Math.abs(netPaise))}`}
          </Text>
        </View>
      </View>

      {/* Proportional In/Out Flow Bar */}
      <View style={styles.barContainer}>
        <View style={[styles.barBackground, { backgroundColor: colors.surfaceElevated }]}>
          <View
            style={[
              styles.incomeBarFill,
              {
                backgroundColor: colors.positive,
                width: `${Math.max(10, 100 - expenseRatio)}%`,
              },
            ]}
          />
          <View
            style={[
              styles.expenseBarFill,
              {
                backgroundColor: colors.negative,
                width: `${Math.max(0, expenseRatio)}%`,
              },
            ]}
          />
        </View>
        <View style={styles.barLegend}>
          <Text style={[styles.legendText, { color: colors.textSecondary, fontFamily: fonts?.regular || "System" }]}>
            {Math.round(100 - expenseRatio)}% saved
          </Text>
          <Text style={[styles.legendText, { color: colors.textSecondary, fontFamily: fonts?.regular || "System" }]}>
            {Math.round(expenseRatio)}% spent
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  titleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cardTitle: {
    fontSize: 15,
  },
  pillsContainer: {
    flexDirection: "row",
    padding: 2,
    borderRadius: 10,
    borderWidth: 1,
    gap: 2,
  },
  periodPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  periodText: {
    fontSize: 11,
  },
  metricsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metricItem: {
    flex: 1,
    gap: 4,
  },
  metricLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  arrowBox: {
    width: 18,
    height: 18,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  metricLabel: {
    fontSize: 11,
  },
  metricValue: {
    fontSize: 15,
    fontVariant: ["tabular-nums"],
  },
  verticalDivider: {
    width: 1,
    height: 32,
    marginHorizontal: 8,
  },
  barContainer: {
    gap: 6,
  },
  barBackground: {
    height: 6,
    borderRadius: 3,
    flexDirection: "row",
    overflow: "hidden",
  },
  incomeBarFill: {
    height: "100%",
  },
  expenseBarFill: {
    height: "100%",
  },
  barLegend: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  legendText: {
    fontSize: 11,
  },
});

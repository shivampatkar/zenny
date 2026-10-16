import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import {
  ArrowLeft,
  Copy,
  RotateCw,
  EyeOff,
  Zap,
  BatteryCharging,
  Bell,
  MessageSquare,
  ShieldCheck,
} from "lucide-react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTheme } from "@/theme";
import { RawCapture, ParseStatus } from "@/features/capture/types";
import {
  getRawCaptures,
  updateRawCaptureStatus,
} from "@/features/capture/db";
import { parseKotakCapture } from "@/features/capture/parsers/kotak";
import { useCapturePermissions } from "@/features/capture/hooks";
import { SimulatorModal } from "@/features/capture/components/SimulatorModal";

const FILTER_OPTIONS: { id: ParseStatus | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "parsed", label: "Parsed" },
  { id: "unparsed", label: "Unparsed" },
  { id: "ignored", label: "Ignored" },
];

export default function CaptureLogScreen() {
  const { colors, fonts } = useTheme();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<ParseStatus | "all">("all");
  const [simulatorVisible, setSimulatorVisible] = useState(false);
  const [copiedId, setCopiedId] = useState<number | string | null>(null);

  const {
    status,
    refresh: refreshPermissions,
    openListenerSettings,
    requestBatteryExemption,
  } = useCapturePermissions();

  const { data: captures = [], isLoading, refetch } = useQuery({
    queryKey: ["raw_captures", filter],
    queryFn: () => getRawCaptures(filter),
  });

  const loadData = useCallback(async () => {
    refreshPermissions();
    await refetch();
    queryClient.invalidateQueries({ queryKey: ["raw_captures"] });
  }, [refreshPermissions, refetch, queryClient]);

  const handleCopyText = async (id: number | string, text: string) => {
    Haptics.selectionAsync();
    await Clipboard.setStringAsync(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleRerunParser = async (item: RawCapture) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const parsed = parseKotakCapture({
      source: item.source,
      sender: item.sender,
      title: item.title,
      body: item.body,
      received_at: item.received_at,
    });

    if (parsed) {
      await updateRawCaptureStatus(item.id, {
        parse_status: "parsed",
        parsed_json: JSON.stringify(parsed),
        error: null,
      });
      Alert.alert("Parser Success", `Successfully parsed ₹${parsed.amountPaise / 100} to ${parsed.merchant || "merchant"}`);
    } else {
      await updateRawCaptureStatus(item.id, {
        parse_status: "unparsed",
        error: "Message structure still did not match Kotak UPI format",
      });
      Alert.alert("Parser Failed", "Could not match message to known Kotak formats.");
    }
    await loadData();
  };

  const handleMarkIgnored = async (id: number | string) => {
    Haptics.selectionAsync();
    await updateRawCaptureStatus(id, { parse_status: "ignored" });
    await loadData();
  };

  const renderStatusTag = (parseStatus: ParseStatus) => {
    let bg = colors.surfaceElevated;
    let fg = colors.textSecondary;
    if (parseStatus === "parsed") {
      bg = colors.positive + "1A";
      fg = colors.positive;
    } else if (parseStatus === "unparsed") {
      bg = colors.negative + "1A";
      fg = colors.negative;
    }

    return (
      <View style={[styles.statusTag, { backgroundColor: bg }]}>
        <Text style={[styles.statusTagText, { color: fg, fontFamily: fonts.semibold }]}>
          {parseStatus.toUpperCase()}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["top"]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <ArrowLeft size={18} color={colors.text} />
          </TouchableOpacity>
          <View>
            <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>
              Capture Log
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
              On-device privacy-first messages
            </Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setSimulatorVisible(true)}
          style={[styles.simBtn, { backgroundColor: colors.primary + "1A" }]}
        >
          <Zap size={14} color={colors.primary} />
          <Text style={[styles.simBtnText, { color: colors.primary, fontFamily: fonts.semibold }]}>
            Simulate
          </Text>
        </TouchableOpacity>
      </View>

      {/* Permission & Background Health Status Banner */}
      <View style={[styles.healthCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.healthRow}>
          <View style={styles.healthItem}>
            <Bell size={15} color={status.hasNotificationListenerPermission ? colors.positive : colors.negative} />
            <Text style={[styles.healthLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Notification Access:
            </Text>
            <Text
              style={[
                styles.healthValue,
                {
                  color: status.hasNotificationListenerPermission ? colors.positive : colors.negative,
                  fontFamily: fonts.semibold,
                },
              ]}
            >
              {status.hasNotificationListenerPermission ? "Active" : "Disabled"}
            </Text>
          </View>

          {!status.hasNotificationListenerPermission ? (
            <TouchableOpacity onPress={openListenerSettings} style={[styles.healthActionBtn, { borderColor: colors.border }]}>
              <Text style={[styles.healthActionText, { color: colors.primary, fontFamily: fonts.semibold }]}>
                Fix
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.healthDivider} />

        <View style={styles.healthRow}>
          <View style={styles.healthItem}>
            <BatteryCharging size={15} color={status.isIgnoringBatteryOptimizations ? colors.positive : colors.negative} />
            <Text style={[styles.healthLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Deep Sleep Whitelist:
            </Text>
            <Text
              style={[
                styles.healthValue,
                {
                  color: status.isIgnoringBatteryOptimizations ? colors.positive : colors.negative,
                  fontFamily: fonts.semibold,
                },
              ]}
            >
              {status.isIgnoringBatteryOptimizations ? "Exempt" : "Optimized"}
            </Text>
          </View>

          {!status.isIgnoringBatteryOptimizations ? (
            <TouchableOpacity onPress={requestBatteryExemption} style={[styles.healthActionBtn, { borderColor: colors.border }]}>
              <Text style={[styles.healthActionText, { color: colors.primary, fontFamily: fonts.semibold }]}>
                Exempt
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Filter Chips */}
      <View style={styles.filterRow}>
        {FILTER_OPTIONS.map((opt) => {
          const isSelected = filter === opt.id;
          return (
            <TouchableOpacity
              key={opt.id}
              onPress={() => {
                Haptics.selectionAsync();
                setFilter(opt.id);
              }}
              style={[
                styles.filterChip,
                {
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  {
                    color: isSelected ? colors.onPrimary : colors.textSecondary,
                    fontFamily: isSelected ? fonts.semibold : fonts.medium,
                  },
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Captures List */}
      <FlatList
        data={captures}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadData} tintColor={colors.primary} />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <ShieldCheck size={40} color={colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: colors.text, fontFamily: fonts.bold }]}>
              No captures found
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
              Bank SMS or notifications arriving on this phone will appear here.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.logCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {/* Header: Source, Sender, Status */}
            <View style={styles.cardHeader}>
              <View style={styles.senderWrap}>
                {item.source === "sms" ? (
                  <MessageSquare size={14} color={colors.textSecondary} />
                ) : (
                  <Bell size={14} color={colors.primary} />
                )}
                <Text style={[styles.senderText, { color: colors.text, fontFamily: fonts.semibold }]}>
                  {item.sender || (item.source === "sms" ? "SMS" : "App Notification")}
                </Text>
                <Text style={[styles.timeText, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                  {new Date(item.received_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </Text>
              </View>
              {renderStatusTag(item.parse_status)}
            </View>

            {/* Raw Message Body */}
            <View style={[styles.rawBodyBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              {item.title ? (
                <Text style={[styles.rawTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  {item.title}
                </Text>
              ) : null}
              <Text style={[styles.rawBody, { color: colors.text, fontFamily: fonts.regular }]}>
                {item.body}
              </Text>
            </View>

            {/* Parsed JSON Preview (if parsed) */}
            {item.parsed_json ? (
              <View style={[styles.parsedBox, { backgroundColor: colors.positive + "0D", borderColor: colors.positive + "30" }]}>
                <Text style={[styles.parsedTitle, { color: colors.positive, fontFamily: fonts.semibold }]}>
                  Parsed Output:
                </Text>
                <Text style={[styles.parsedJson, { color: colors.text, fontFamily: fonts.regular }]}>
                  {item.parsed_json}
                </Text>
              </View>
            ) : null}

            {/* Error (if unparsed) */}
            {item.error ? (
              <Text style={[styles.errorText, { color: colors.negative, fontFamily: fonts.regular }]}>
                Error: {item.error}
              </Text>
            ) : null}

            {/* Actions Bar */}
            <View style={[styles.cardActions, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                onPress={() => handleCopyText(item.id, item.body)}
                style={[styles.actionBtn, { borderColor: colors.border }]}
              >
                <Copy size={13} color={copiedId === item.id ? colors.positive : colors.textSecondary} />
                <Text
                  style={[
                    styles.actionBtnText,
                    {
                      color: copiedId === item.id ? colors.positive : colors.textSecondary,
                      fontFamily: fonts.medium,
                    },
                  ]}
                >
                  {copiedId === item.id ? "Copied" : "Copy Raw"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleRerunParser(item)}
                style={[styles.actionBtn, { borderColor: colors.border }]}
              >
                <RotateCw size={13} color={colors.textSecondary} />
                <Text style={[styles.actionBtnText, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  Re-parse
                </Text>
              </TouchableOpacity>

              {item.parse_status !== "ignored" ? (
                <TouchableOpacity
                  onPress={() => handleMarkIgnored(item.id)}
                  style={[styles.actionBtn, { borderColor: colors.border }]}
                >
                  <EyeOff size={13} color={colors.textSecondary} />
                  <Text style={[styles.actionBtnText, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                    Ignore
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        )}
      />

      {/* Simulator Modal */}
      <SimulatorModal
        visible={simulatorVisible}
        onClose={() => setSimulatorVisible(false)}
        onSimulated={loadData}
      />
    </SafeAreaView>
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
    paddingTop: 8,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 20,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  simBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  simBtnText: {
    fontSize: 12,
  },
  healthCard: {
    marginHorizontal: 20,
    marginTop: 14,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  healthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  healthItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  healthLabel: {
    fontSize: 12.5,
  },
  healthValue: {
    fontSize: 12.5,
  },
  healthActionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  healthActionText: {
    fontSize: 11.5,
  },
  healthDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(150, 150, 150, 0.2)",
    marginVertical: 10,
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12.5,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 14,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: "center",
    paddingHorizontal: 40,
  },
  logCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  senderWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  senderText: {
    fontSize: 13.5,
  },
  timeText: {
    fontSize: 11.5,
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusTagText: {
    fontSize: 10,
  },
  rawBodyBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  rawTitle: {
    fontSize: 13,
  },
  rawBody: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  parsedBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  parsedTitle: {
    fontSize: 11,
  },
  parsedJson: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  errorText: {
    fontSize: 11.5,
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 12,
  },
});

import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { useTheme } from "@/theme";
import { PressableScale } from "@/components/PressableScale";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useCreateReserve } from "@/features/reserves/hooks";
import { ReserveKind } from "@/features/reserves/types";
import { toPaise } from "@/lib/money";

const KIND_OPTIONS: { id: ReserveKind; label: string }[] = [
  { id: "emi", label: "EMI" },
  { id: "goal", label: "Savings Goal" },
  { id: "emergency", label: "Emergency Fund" },
];

export default function AddReserveScreen() {
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  const createMutation = useCreateReserve();

  const [kind, setKind] = useState<ReserveKind>("emi");
  const [name, setName] = useState("");
  const [monthlyRupees, setMonthlyRupees] = useState("");
  const [targetRupees, setTargetRupees] = useState("");
  const [dueDay, setDueDay] = useState("5");
  const [targetMonths, setTargetMonths] = useState("6");

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Missing Name", "Please enter a name for this reserve.");
      return;
    }

    const monthlyPaise = monthlyRupees.trim() ? toPaise(monthlyRupees) : 0;
    const targetPaise = targetRupees.trim() ? toPaise(targetRupees) : null;
    const dueDayNum = parseInt(dueDay, 10) || null;

    if (kind === "emi" && (!monthlyPaise || monthlyPaise <= 0)) {
      Alert.alert("Missing Amount", "Please enter the monthly EMI amount.");
      return;
    }

    if (kind === "goal" && (!targetPaise || targetPaise <= 0)) {
      Alert.alert("Missing Target", "Please enter a target goal amount.");
      return;
    }

    let targetDateStr: string | null = null;
    if (kind === "goal") {
      const months = parseInt(targetMonths, 10) || 6;
      targetDateStr = new Date(Date.now() + months * 30 * 24 * 60 * 60 * 1000).toISOString();
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    await createMutation.mutateAsync({
      kind,
      name: name.trim(),
      monthly_amount: monthlyPaise > 0 ? monthlyPaise : null,
      target_amount: targetPaise,
      due_day: kind === "emi" ? dueDayNum : null,
      target_date: targetDateStr,
    });

    router.back();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.text, fontFamily: fonts.bold }]}>
            New Reserve
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            Reserve money for commitments and dreams
          </Text>
        </View>
        <PressableScale
          haptic
          onPress={() => router.back()}
          style={[styles.closeButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <X size={18} color={colors.text} />
        </PressableScale>
      </View>

      <ScrollView
        contentContainerStyle={[styles.formContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Kind Picker */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            Type of Reserve
          </Text>
          <SegmentedControl options={KIND_OPTIONS} value={kind} onChange={setKind} />
        </View>

        {/* Title */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            Title / Name
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={
              kind === "emi"
                ? "e.g. iPhone 16 EMI, Car Loan"
                : kind === "goal"
                ? "e.g. Goa Vacation, MacBook Pro"
                : "e.g. 6-Month Emergency Cushion"
            }
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.input,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
                fontFamily: fonts.medium,
              },
            ]}
          />
        </View>

        {/* Monthly Commitment */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            {kind === "emi"
              ? "Monthly EMI Amount (₹)"
              : kind === "emergency"
              ? "Monthly Addition to Cushion (₹)"
              : "Monthly Savings Target (₹, optional)"}
          </Text>
          <TextInput
            value={monthlyRupees}
            onChangeText={setMonthlyRupees}
            keyboardType="numeric"
            placeholder="e.g. 4500"
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.input,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
                fontFamily: fonts.bold,
              },
            ]}
          />
        </View>

        {/* Specific EMI: Due Day */}
        {kind === "emi" ? (
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Due Day of the Month (1 to 31)
            </Text>
            <TextInput
              value={dueDay}
              onChangeText={setDueDay}
              keyboardType="number-pad"
              placeholder="5"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                  fontFamily: fonts.medium,
                },
              ]}
            />
          </View>
        ) : null}

        {/* Specific Goal: Target Total and Duration */}
        {kind === "goal" || kind === "emergency" ? (
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Total Target Goal Amount (₹)
            </Text>
            <TextInput
              value={targetRupees}
              onChangeText={setTargetRupees}
              keyboardType="numeric"
              placeholder="e.g. 50000"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                  fontFamily: fonts.bold,
                },
              ]}
            />
          </View>
        ) : null}

        {kind === "goal" ? (
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Target Duration (Months from now)
            </Text>
            <TextInput
              value={targetMonths}
              onChangeText={setTargetMonths}
              keyboardType="number-pad"
              placeholder="6"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                  fontFamily: fonts.medium,
                },
              ]}
            />
          </View>
        ) : null}

        {/* Save button */}
        <PressableScale
          haptic
          onPress={handleSave}
          style={[styles.saveButton, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.saveButtonText, { fontFamily: fonts.bold }]}>
            Create Reserve
          </Text>
        </PressableScale>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  formContent: {
    paddingHorizontal: 20,
    gap: 20,
    paddingTop: 8,
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
  },
  saveButton: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
  },
});

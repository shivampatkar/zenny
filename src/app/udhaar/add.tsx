import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MessageCircle, X } from "lucide-react-native";
import { useTheme } from "@/theme";
import { PressableScale } from "@/components/PressableScale";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useCreateUdhaarEntry } from "@/features/udhaar/hooks";
import { UdhaarDirection } from "@/features/udhaar/types";
import { toPaise } from "@/lib/money";
import { useUpiSettings } from "@/features/profile/useUpiSettings";
import { generateWhatsAppReminderUrl } from "@/features/udhaar/utils";

const DIRECTION_OPTIONS: { id: UdhaarDirection; label: string }[] = [
  { id: "gave", label: "You Gave (Lent)" },
  { id: "took", label: "You Took (Borrowed)" },
];

export default function AddUdhaarScreen() {
  const { colors, fonts } = useTheme();
  const insets = useSafeAreaInsets();
  const createMutation = useCreateUdhaarEntry();
  const { upiId, payeeName, autoPromptWhatsApp } = useUpiSettings();

  const [direction, setDirection] = useState<UdhaarDirection>("gave");
  const [friendName, setFriendName] = useState("");
  const [phone, setPhone] = useState("");
  const [rupees, setRupees] = useState("");
  const [note, setNote] = useState("");
  const [sendWhatsAppReminder, setSendWhatsAppReminder] = useState(autoPromptWhatsApp);

  const handleSave = async () => {
    if (!friendName.trim()) {
      Alert.alert("Missing Name", "Please enter the friend's name.");
      return;
    }

    const amountPaise = rupees.trim() ? toPaise(rupees) : 0;
    if (!amountPaise || amountPaise <= 0) {
      Alert.alert("Missing Amount", "Please enter a valid amount.");
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    await createMutation.mutateAsync({
      friend_name: friendName.trim(),
      friend_phone: phone.trim() ? phone.trim() : null,
      direction,
      amount: amountPaise,
      note: note.trim() ? note.trim() : null,
    });

    // Auto-launch WhatsApp if lent and toggle is enabled
    if (direction === "gave" && sendWhatsAppReminder) {
      const waUrl = generateWhatsAppReminderUrl(
        friendName.trim(),
        phone.trim() ? phone.trim() : null,
        amountPaise,
        note.trim() ? note.trim() : null,
        { upiId, payeeName }
      );
      const supported = await Linking.canOpenURL(waUrl);
      if (supported) {
        await Linking.openURL(waUrl);
      }
    }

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
            New Udhaar Entry
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            Record who gave or took money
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
        {/* Direction Toggle */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            Type of Transaction
          </Text>
          <SegmentedControl options={DIRECTION_OPTIONS} value={direction} onChange={setDirection} />
        </View>

        {/* Friend Name */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            Friend{"'"}s Name
          </Text>
          <TextInput
            value={friendName}
            onChangeText={setFriendName}
            placeholder="e.g. Rahul Sharma"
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

        {/* Amount */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            Amount (₹)
          </Text>
          <TextInput
            value={rupees}
            onChangeText={setRupees}
            keyboardType="numeric"
            placeholder="e.g. 500"
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.input,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
                fontFamily: fonts.bold,
                fontSize: 18,
              },
            ]}
          />
        </View>

        {/* Phone Number (Optional) */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            Phone Number (Optional, for WhatsApp Reminders)
          </Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="e.g. 9876543210"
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

        {/* Note */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
            Note / What was this for?
          </Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="e.g. Dinner at Social, Cab share, Movie tickets"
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

        {/* WhatsApp Reminder Toggle (for lent money) */}
        {direction === "gave" ? (
          <View
            style={[
              styles.toggleCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.toggleCardLeft}>
              <View style={[styles.waBadge, { backgroundColor: "rgba(37, 211, 102, 0.12)" }]}>
                <MessageCircle size={18} color="#25D366" />
              </View>
              <View style={styles.toggleTextCol}>
                <Text style={[styles.toggleTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                  Send WhatsApp Reminder on Save
                </Text>
                <Text style={[styles.toggleSubtitle, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  Pre-fills message with 1-tap UPI payment link
                </Text>
              </View>
            </View>
            <Switch
              value={sendWhatsAppReminder}
              onValueChange={setSendWhatsAppReminder}
              thumbColor={sendWhatsAppReminder ? "#25D366" : colors.surfaceElevated}
              trackColor={{
                false: colors.border,
                true: "rgba(37, 211, 102, 0.4)",
              }}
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
            Save Udhaar Entry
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
  toggleCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 4,
  },
  toggleCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    marginRight: 10,
  },
  waBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  toggleTextCol: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 13,
  },
  toggleSubtitle: {
    fontSize: 11,
    marginTop: 2,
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


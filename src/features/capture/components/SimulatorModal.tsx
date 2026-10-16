import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { X, Sparkles, MessageSquare, Bell, Zap } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { NotificationCapture } from "modules/notification-capture";

interface SimulatorModalProps {
  visible: boolean;
  onClose: () => void;
  onSimulated: () => void;
}

export const SimulatorModal: React.FC<SimulatorModalProps> = ({
  visible,
  onClose,
  onSimulated,
}) => {
  const { colors, fonts } = useTheme();
  const [customMerchant, setCustomMerchant] = useState("Swiggy");
  const [customAmount, setCustomAmount] = useState("450.00");

  const simulateSms = (merchant: string, amount: string) => {
    Haptics.selectionAsync();
    const upiRef = Math.floor(100000000000 + Math.random() * 900000000000).toString();
    const body = `Sent Rs.${amount} from Kotak Bank A/c X1234 to ${merchant} on 21-09-26. UPI Ref ${upiRef}. Not done by you? Tap https://kotak.bank.in/KBANKT/Fraud`;

    NotificationCapture.injectSimulatedCapture({
      source: "sms",
      sender: "AX-KOTAKB-S",
      body,
    });
    onSimulated();
    onClose();
  };

  const simulateApp = (merchant: string, amount: string) => {
    Haptics.selectionAsync();
    NotificationCapture.injectSimulatedCapture({
      source: "app",
      sender: "com.msf.kbank.mobile",
      title: `₹${amount} paid to ${merchant}`,
      body: `Amount debited from XX1234. Check out details.`,
    });
    onSimulated();
    onClose();
  };

  const simulateBothMerge = (merchant: string, amount: string) => {
    Haptics.selectionAsync();
    const upiRef = Math.floor(100000000000 + Math.random() * 900000000000).toString();
    const now = Date.now();

    // 1. Kotak811 app notification with full merchant name
    NotificationCapture.injectSimulatedCapture({
      source: "app",
      sender: "com.msf.kbank.mobile",
      title: `₹${amount} paid to ${merchant}`,
      body: `Amount debited from XX1234. Check out details.`,
      receivedAt: now,
    });

    // 2. Kotak SMS with UPI ref and possibly truncated merchant
    const truncated = merchant.length > 15 ? merchant.substring(0, 14) : merchant;
    NotificationCapture.injectSimulatedCapture({
      source: "sms",
      sender: "AX-KOTAKB-S",
      body: `Sent Rs.${amount} from Kotak Bank A/c X1234 to ${truncated} on 21-09-26. UPI Ref ${upiRef}.`,
      receivedAt: now + 2000, // 2 seconds later
    });

    onSimulated();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <SafeAreaView style={[styles.sheet, { backgroundColor: colors.surface }]}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.headerLeft}>
              <View style={[styles.iconWrap, { backgroundColor: colors.primary + "1A" }]}>
                <Zap size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>
                  Payment Simulator
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                  Test Kotak auto-capture & deduplication
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}>
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Quick Presets */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold }]}>
              1-TAP TEST PRESETS
            </Text>

            {/* Merge Test Preset */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => simulateBothMerge("Shell Fuel Station", "1,200.00")}
              style={[
                styles.presetCard,
                {
                  backgroundColor: colors.positive + "10",
                  borderColor: colors.positive + "40",
                },
              ]}
            >
              <View style={[styles.presetIcon, { backgroundColor: colors.positive + "20" }]}>
                <Sparkles size={20} color={colors.positive} />
              </View>
              <View style={styles.presetInfo}>
                <View style={styles.row}>
                  <Text style={[styles.presetTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                    Test Cross-Source Merge (Shell ₹1,200)
                  </Text>
                </View>
                <Text style={[styles.presetDesc, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                  Simulates both SMS & App notification to test automatic cross-source deduplication.
                </Text>
              </View>
            </TouchableOpacity>

            {/* SMS Only Preset */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => simulateSms("Swiggy Bangalore", "450.00")}
              style={[
                styles.presetCard,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <View style={[styles.presetIcon, { backgroundColor: colors.surface }]}>
                <MessageSquare size={18} color={colors.text} />
              </View>
              <View style={styles.presetInfo}>
                <Text style={[styles.presetTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Kotak UPI SMS (Swiggy ₹450)
                </Text>
                <Text style={[styles.presetDesc, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                  Simulates standard bank SMS from AX-KOTAKB-S with UPI Ref.
                </Text>
              </View>
            </TouchableOpacity>

            {/* App Notification Preset */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => simulateApp("Starbucks Coffee", "320.00")}
              style={[
                styles.presetCard,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <View style={[styles.presetIcon, { backgroundColor: colors.primary + "1A" }]}>
                <Bell size={18} color={colors.primary} />
              </View>
              <View style={styles.presetInfo}>
                <Text style={[styles.presetTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Kotak811 App Notification (Starbucks ₹320)
                </Text>
                <Text style={[styles.presetDesc, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                  Simulates full-name app push notification from Kotak811.
                </Text>
              </View>
            </TouchableOpacity>

            {/* Custom Input */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: fonts.semibold, marginTop: 18 }]}>
              CUSTOM TEST PAYMENT
            </Text>

            <View style={[styles.customBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  Merchant Name
                </Text>
                <TextInput
                  value={customMerchant}
                  onChangeText={setCustomMerchant}
                  placeholder="e.g. Zomato, Chai Point"
                  placeholderTextColor={colors.textSecondary}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, fontFamily: fonts.medium }]}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  Amount (₹)
                </Text>
                <TextInput
                  value={customAmount}
                  onChangeText={setCustomAmount}
                  keyboardType="decimal-pad"
                  placeholder="e.g. 150.00"
                  placeholderTextColor={colors.textSecondary}
                  style={[styles.input, { color: colors.text, borderColor: colors.border, fontFamily: fonts.medium }]}
                />
              </View>

              <View style={styles.customButtonsRow}>
                <TouchableOpacity
                  onPress={() => simulateSms(customMerchant, customAmount)}
                  style={[styles.customBtn, { borderColor: colors.border }]}
                >
                  <Text style={[styles.customBtnText, { color: colors.text, fontFamily: fonts.medium }]}>
                    Send SMS
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => simulateApp(customMerchant, customAmount)}
                  style={[styles.customBtn, { borderColor: colors.border }]}
                >
                  <Text style={[styles.customBtnText, { color: colors.text, fontFamily: fonts.medium }]}>
                    Send App Notif
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => simulateBothMerge(customMerchant, customAmount)}
                  style={[styles.customBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
                >
                  <Text style={[styles.customBtnText, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
                    Send Both
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "85%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 17,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 11,
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  presetCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  presetIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  presetInfo: {
    flex: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  presetTitle: {
    fontSize: 14,
  },
  presetDesc: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  customBox: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    marginBottom: 30,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  customButtonsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 6,
  },
  customBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  customBtnText: {
    fontSize: 13,
  },
});

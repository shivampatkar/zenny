import React, { useState } from "react";
import {
  Alert,
  Modal,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { Copy, MessageCircle, QrCode, Share2, X } from "lucide-react-native";
import { useTheme } from "@/theme";
import { PressableScale } from "@/components/PressableScale";
import { formatMoney } from "@/lib/money";
import {
  buildUpiPaymentUrl,
  generateWhatsAppReminderUrl,
} from "../utils";

interface UpiQrModalProps {
  visible: boolean;
  onClose: () => void;
  friendName: string;
  friendPhone: string | null;
  amountPaise: number;
  note?: string | null;
  upiId: string;
  payeeName: string;
}

export function UpiQrModal({
  visible,
  onClose,
  friendName,
  friendPhone,
  amountPaise,
  note,
  upiId,
  payeeName,
}: UpiQrModalProps) {
  const { colors, fonts } = useTheme();
  const [copied, setCopied] = useState(false);

  const cleanAmountPaise = Math.abs(amountPaise);
  const upiUrl = buildUpiPaymentUrl({
    upiId,
    payeeName,
    amountPaise: cleanAmountPaise,
    note: note || `Zenny - ${friendName}`,
  });

  const handleCopyUpi = async () => {
    Haptics.selectionAsync();
    await Clipboard.setStringAsync(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyPaymentLink = async () => {
    Haptics.selectionAsync();
    await Clipboard.setStringAsync(upiUrl);
    Alert.alert("Link Copied", "UPI Payment Link copied to clipboard!");
  };

  const handleSendWhatsApp = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const waUrl = generateWhatsAppReminderUrl(
      friendName,
      friendPhone,
      cleanAmountPaise,
      note,
      { upiId, payeeName }
    );

    const supported = await Linking.canOpenURL(waUrl);
    if (supported) {
      await Linking.openURL(waUrl);
    } else {
      Alert.alert(
        "WhatsApp Unavailable",
        "Could not open WhatsApp directly. You can use the Share button instead."
      );
    }
  };

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const amountStr = formatMoney(cleanAmountPaise);
    const noteText = note ? ` for ${note}` : "";
    try {
      await Share.share({
        message: `Hey ${friendName}! Just a reminder regarding ${amountStr}${noteText} on Zenny.\n\n👉 Pay directly with UPI:\n${upiUrl}\n\nUPI ID: ${upiId}`,
      });
    } catch {
      // Ignored
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerLeft}>
              <View style={[styles.qrIconBadge, { backgroundColor: "rgba(34, 197, 139, 0.12)" }]}>
                <QrCode size={18} color={colors.positive} />
              </View>
              <View>
                <Text style={[styles.modalTitle, { color: colors.text, fontFamily: fonts.bold }]}>
                  Dynamic UPI QR
                </Text>
                <Text style={[styles.modalSub, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                  Instant scan & pay for {friendName}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}
            >
              <X size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Amount Headline */}
          <View style={styles.amountContainer}>
            <Text style={[styles.amountLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Amount Due
            </Text>
            <Text style={[styles.amountValue, { color: colors.positive, fontFamily: fonts.extrabold }]}>
              {formatMoney(cleanAmountPaise)}
            </Text>
            {note ? (
              <Text style={[styles.noteText, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
                {note}
              </Text>
            ) : null}
          </View>

          {/* QR Code Container (Always crisp white background for reliable camera scanning) */}
          <View style={styles.qrWrapper}>
            <View style={styles.qrCard}>
              <QRCode
                value={upiUrl}
                size={180}
                color="#0D1117"
                backgroundColor="#FFFFFF"
              />
            </View>
            <Text style={[styles.scanHint, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              Scan using Google Pay, PhonePe, Paytm, or BHIM
            </Text>
          </View>

          {/* Payee UPI ID Pill */}
          <PressableScale
            haptic
            onPress={handleCopyUpi}
            style={[styles.upiPill, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
          >
            <Text style={[styles.upiLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              UPI ID:
            </Text>
            <Text style={[styles.upiValue, { color: colors.text, fontFamily: fonts.bold }]}>
              {upiId}
            </Text>
            <View style={styles.copyIconWrap}>
              <Copy size={13} color={copied ? colors.positive : colors.textSecondary} />
              <Text
                style={[
                  styles.copyStatus,
                  { color: copied ? colors.positive : colors.textSecondary, fontFamily: fonts.medium },
                ]}
              >
                {copied ? "Copied!" : "Copy"}
              </Text>
            </View>
          </PressableScale>

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            <PressableScale
              haptic
              onPress={handleSendWhatsApp}
              style={[styles.primaryAction, { backgroundColor: "#25D366" }]}
            >
              <MessageCircle size={18} color="#FFFFFF" />
              <Text style={[styles.primaryActionText, { fontFamily: fonts.bold }]}>
                Send on WhatsApp
              </Text>
            </PressableScale>

            <View style={styles.secondaryActionsRow}>
              <PressableScale
                haptic
                onPress={handleCopyPaymentLink}
                style={[styles.secondaryAction, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
              >
                <Copy size={15} color={colors.text} />
                <Text style={[styles.secondaryActionText, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Copy Link
                </Text>
              </PressableScale>

              <PressableScale
                haptic
                onPress={handleShare}
                style={[styles.secondaryAction, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
              >
                <Share2 size={15} color={colors.text} />
                <Text style={[styles.secondaryActionText, { color: colors.text, fontFamily: fonts.semibold }]}>
                  Share...
                </Text>
              </PressableScale>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8,
  },
  modalHeader: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  qrIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 16,
  },
  modalSub: {
    fontSize: 12,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  amountContainer: {
    alignItems: "center",
    marginBottom: 14,
  },
  amountLabel: {
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  amountValue: {
    fontSize: 30,
    fontVariant: ["tabular-nums"],
  },
  noteText: {
    fontSize: 13,
    marginTop: 2,
  },
  qrWrapper: {
    alignItems: "center",
    marginBottom: 14,
  },
  qrCard: {
    backgroundColor: "#FFFFFF",
    padding: 14,
    borderRadius: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  scanHint: {
    fontSize: 11,
    marginTop: 8,
  },
  upiPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 100,
    borderWidth: 1,
    gap: 6,
    marginBottom: 18,
  },
  upiLabel: {
    fontSize: 12,
  },
  upiValue: {
    fontSize: 12,
  },
  copyIconWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginLeft: 4,
  },
  copyStatus: {
    fontSize: 11,
  },
  actionsContainer: {
    width: "100%",
    gap: 10,
  },
  primaryAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 14,
    gap: 8,
  },
  primaryActionText: {
    color: "#FFFFFF",
    fontSize: 14,
  },
  secondaryActionsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  secondaryAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  secondaryActionText: {
    fontSize: 13,
  },
});

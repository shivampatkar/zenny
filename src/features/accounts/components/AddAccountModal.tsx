import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme";
import { useCreateAccount } from "../hooks";
import { BANK_PRESETS, AccountType } from "../types";
import { toPaise } from "@/lib/money";
import { X, Landmark, Wallet, Check, AlertCircle } from "lucide-react-native";

export interface AddAccountModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AddAccountModal: React.FC<AddAccountModalProps> = ({ visible, onClose }) => {
  const { colors, fonts } = useTheme() as any;
  const createAccountMutation = useCreateAccount();

  const [selectedPreset, setSelectedPreset] = useState<string>("hdfc");
  const [name, setName] = useState<string>("HDFC Bank");
  const [type, setType] = useState<AccountType>("bank");
  const [last4, setLast4] = useState<string>("");
  const [openingBalance, setOpeningBalance] = useState<string>("");
  const [includeInSpendable, setIncludeInSpendable] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSelectPreset = (presetId: string) => {
    Haptics.selectionAsync();
    setSelectedPreset(presetId);
    const preset = BANK_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setName(preset.name);
      setType(preset.type);
      setIncludeInSpendable(preset.defaultSpendable);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setErrorMsg("Please enter an account name.");
      return;
    }

    if (type === "bank" && last4.trim() && !/^\d{4}$/.test(last4.trim())) {
      setErrorMsg("Last 4 digits must be exactly 4 numbers.");
      return;
    }

    setErrorMsg(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const paise = toPaise(openingBalance || "0");

    try {
      await createAccountMutation.mutateAsync({
        name: name.trim(),
        type,
        last4: last4.trim() || undefined,
        opening_balance: paise,
        include_in_spendable: includeInSpendable,
      });
    } catch {
      setErrorMsg("Couldn’t save this account. Try again.");
      return;
    }

    // Reset and close
    setOpeningBalance("");
    setLast4("");
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: colors.text, fontFamily: fonts?.bold || "System" }]}>
                Add Bank or Account
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: fonts?.medium || "System" }]}>
                Support any Indian bank, card, or cash wallet
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: colors.surfaceElevated }]}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <X size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollArea} keyboardShouldPersistTaps="handled">
            {errorMsg && (
              <View style={[styles.errorRow, { backgroundColor: colors.surfaceElevated, borderColor: colors.negative }]}>
                <AlertCircle size={16} color={colors.negative} />
                <Text style={[styles.errorText, { color: colors.negative }]}>{errorMsg}</Text>
              </View>
            )}

            {/* Quick Bank Presets */}
            <Text style={[styles.sectionLabel, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
              Popular Banks & Cash
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetsRow}>
              {BANK_PRESETS.map((preset) => {
                const isSelected = selectedPreset === preset.id;
                return (
                  <TouchableOpacity
                    key={preset.id}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: isSelected ? colors.surfaceElevated : colors.surface,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => handleSelectPreset(preset.id)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.colorDot, { backgroundColor: preset.color }]} />
                    <Text
                      style={[
                        styles.presetText,
                        {
                          color: isSelected ? colors.text : colors.textSecondary,
                          fontFamily: isSelected ? fonts?.bold || "System" : fonts?.medium || "System",
                        },
                      ]}
                    >
                      {preset.shortName}
                    </Text>
                    {isSelected && <Check size={14} color={colors.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Account Name */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
                Account Display Name
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="e.g. HDFC Salary, SBI Savings"
                placeholderTextColor={colors.textSecondary}
                value={name}
                onChangeText={setName}
              />
            </View>

            {/* Type selector */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
                Account Type
              </Text>
              <View style={styles.typeRow}>
                {(["bank", "cash", "savings"] as AccountType[]).map((t) => {
                  const isSelected = type === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[
                        styles.typeBtn,
                        {
                          backgroundColor: isSelected ? colors.primary : colors.surfaceElevated,
                          borderColor: colors.border,
                        },
                      ]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setType(t);
                      }}
                      activeOpacity={0.7}
                    >
                      {t === "bank" && <Landmark size={16} color={isSelected ? colors.onPrimary : colors.text} />}
                      {t === "cash" && <Wallet size={16} color={isSelected ? colors.onPrimary : colors.text} />}
                      <Text
                        style={[
                          styles.typeText,
                          {
                            color: isSelected ? colors.onPrimary : colors.text,
                            fontFamily: isSelected ? fonts?.bold || "System" : fonts?.medium || "System",
                          },
                        ]}
                      >
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Last 4 Digits (for bank) */}
            {type === "bank" && (
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
                  Last 4 Digits of Account / Card
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                  placeholder="e.g. 4567 (used to match bank SMS)"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="numeric"
                  maxLength={4}
                  value={last4}
                  onChangeText={setLast4}
                />
              </View>
            )}

            {/* Opening Balance */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary, fontFamily: fonts?.semibold || "System" }]}>
                Current / Opening Balance (₹)
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                placeholder="₹ 0.00"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
                value={openingBalance}
                onChangeText={setOpeningBalance}
              />
            </View>

            {/* Spendable Toggle */}
            <View style={[styles.toggleRow, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              <View style={styles.toggleInfo}>
                <Text style={[styles.toggleTitle, { color: colors.text, fontFamily: fonts?.semibold || "System" }]}>
                  Include in Spendable Money
                </Text>
                <Text style={[styles.toggleSubtitle, { color: colors.textSecondary }]}>
                  Counts towards your daily safe-to-spend allowance
                </Text>
              </View>
              <Switch
                value={includeInSpendable}
                onValueChange={setIncludeInSpendable}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.onPrimary}
              />
            </View>
          </ScrollView>

          {/* Action button */}
          <TouchableOpacity
            style={[
              styles.saveBtn,
              { backgroundColor: colors.primary, opacity: createAccountMutation.isPending ? 0.7 : 1 },
            ]}
            onPress={handleSave}
            disabled={createAccountMutation.isPending}
            activeOpacity={0.8}
          >
            {createAccountMutation.isPending ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={[styles.saveBtnText, { color: colors.onPrimary, fontFamily: fonts?.bold || "System" }]}>
                Save Account
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.65)",
  },
  modalCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    maxHeight: "88%",
    padding: 20,
    paddingBottom: Platform.OS === "ios" ? 36 : 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollArea: {
    marginBottom: 16,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
    gap: 8,
  },
  errorText: {
    fontSize: 13,
  },
  sectionLabel: {
    fontSize: 13,
    marginBottom: 8,
  },
  presetsRow: {
    marginBottom: 16,
  },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
    gap: 6,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  presetText: {
    fontSize: 13,
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  typeRow: {
    flexDirection: "row",
    gap: 8,
  },
  typeBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  typeText: {
    fontSize: 13,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
    marginBottom: 10,
  },
  toggleInfo: {
    flex: 1,
    paddingRight: 10,
  },
  toggleTitle: {
    fontSize: 14,
    marginBottom: 2,
  },
  toggleSubtitle: {
    fontSize: 12,
  },
  saveBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    fontSize: 16,
  },
});

import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ArrowRight, BookOpen } from "lucide-react-native";
import { formatMoney } from "@/lib/money";
import { useTheme } from "@/theme";

const storageKey = "@zenny:budget_walkthrough_v1";
const steps = [
  { title: "Start with an account", body: "On Home, Add bank records an account and its opening balance. Try adding ₹5,000 to this practice budget.", action: "Add ₹5,000", available: 0 },
  { title: "Set money aside", body: "Your practice account holds ₹5,000. Reserve ₹2,000 for rent to see how much you can still spend.", action: "Reserve ₹2,000", available: 500000 },
  { title: "Record an expense", body: "Rent is covered. Try recording ₹250 for groceries and see what happens to your spendable balance.", action: "Spend ₹250", available: 300000 },
  { title: "Your budget adds up", body: "After groceries, your account holds ₹4,750. With ₹2,000 reserved for rent, you have ₹2,750 left to spend.", action: "Finish walkthrough", available: 275000 },
];

export function BudgetWalkthrough() {
  const { colors, fonts } = useTheme();
  const [step, setStep] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(storageKey)
      .then((seen) => { if (mounted && !seen) setStep(0); })
      .catch(() => {})
      .finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);

  function dismiss() {
    setStep(null);
    void AsyncStorage.setItem(storageKey, "seen").catch(() => {});
  }

  if (!ready) return null;
  if (step === null) {
    return (
      <Pressable accessibilityRole="button" onPress={() => setStep(0)} style={[styles.launch, { borderColor: colors.border }]}>
        <BookOpen size={18} color={colors.primary} />
        <Text style={{ flex: 1, color: colors.text, fontFamily: fonts.semibold }}>Budget walkthrough</Text>
        <ArrowRight size={16} color={colors.primary} />
      </Pressable>
    );
  }

  const current = steps[step];
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.row}>
        <Text style={{ color: colors.primary, fontFamily: fonts.bold }}>Practice budget · {step + 1}/{steps.length}</Text>
        <Pressable accessibilityRole="button" onPress={dismiss} style={styles.link}>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium }}>Skip</Text>
        </Pressable>
      </View>
      <View style={styles.progress}>
        {steps.map((item, i) => <View key={item.title} style={[styles.segment, { backgroundColor: i <= step ? colors.primary : colors.border }]} />)}
      </View>
      <View accessibilityLiveRegion="polite" accessible>
        <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>{current.title}</Text>
        <Text style={[styles.body, { color: colors.textSecondary, fontFamily: fonts.regular }]}>{current.body}</Text>
        <View style={[styles.balance, { backgroundColor: colors.surfaceElevated }]}>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium }}>Practice spendable</Text>
          <Text style={{ color: colors.text, fontFamily: fonts.bold }}>{formatMoney(current.available)}</Text>
        </View>
      </View>
      <View style={styles.buttons}>
        {step > 0 && <Pressable accessibilityRole="button" onPress={() => setStep(step - 1)} style={styles.link}>
          <Text style={{ color: colors.text, fontFamily: fonts.semibold }}>Back</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" onPress={() => step === steps.length - 1 ? dismiss() : setStep(step + 1)} style={[styles.primary, { backgroundColor: colors.primary }]}>
          <Text style={{ color: colors.onPrimary, fontFamily: fonts.bold }}>{current.action}</Text>
          <ArrowRight color={colors.onPrimary} size={16} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 18, paddingBottom: 18, paddingTop: 4, borderWidth: 1, borderRadius: 22, gap: 12 },
  launch: { minHeight: 46, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, borderWidth: 1 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  link: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  progress: { flexDirection: "row", gap: 4 },
  segment: { flex: 1, height: 3, borderRadius: 3 },
  title: { fontSize: 22, letterSpacing: -0.6 },
  body: { fontSize: 14, lineHeight: 21, marginTop: 5 },
  balance: { marginTop: 14, padding: 12, borderRadius: 12, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 },
  buttons: { flexDirection: "row", gap: 12, alignItems: "center" },
  primary: { flex: 1, minHeight: 46, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
});

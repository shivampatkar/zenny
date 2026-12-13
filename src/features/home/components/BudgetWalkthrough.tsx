import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { useReducedMotion } from "react-native-reanimated";
import { useFocusEffect } from "expo-router";
import { create } from "zustand";
import { ArrowRight, BookOpen } from "lucide-react-native";
import { formatMoney } from "@/lib/money";
import { useTheme } from "@/theme";

const PRACTICE_INTRO_ASSET = require("../../../../assets/images/walkthrough/practice_intro.png");
const RESERVE_COINS_ANIMATED = require("../../../../assets/images/walkthrough/reserve_coins_once.webp");
const RESERVE_COINS_STILL = require("../../../../assets/images/walkthrough/reserve_coins_still.png");

const storageKey = "@zenny:budget_walkthrough_v1";
const steps = [
  {
    title: "Start with an account",
    body: "In Accounts, Add account records an account and its opening balance. Try adding ₹5,000 to this practice budget.",
    action: "Add ₹5,000",
    available: 0,
  },
  {
    title: "Set money aside",
    body: "Your practice account holds ₹5,000. Reserve ₹2,000 for rent to see how much you can still spend.",
    action: "Reserve ₹2,000",
    available: 500000,
  },
  {
    title: "Record an expense",
    body: "Rent is covered. Try recording ₹250 for groceries and see what happens to your spendable balance.",
    action: "Spend ₹250",
    available: 300000,
  },
  {
    title: "Your budget adds up",
    body: "After groceries, your account holds ₹4,750. With ₹2,000 reserved for rent, you have ₹2,750 left to spend.",
    action: "Finish walkthrough",
    available: 275000,
  },
];

interface WalkthroughStore {
  step: number | null;
  setStep: (step: number | null) => void;
  requestReplay: () => void;
}

export const useWalkthroughStore = create<WalkthroughStore>((set) => ({
  step: null,
  setStep: (step) => set({ step }),
  requestReplay: () => set({ step: 0 }),
}));

export function requestBudgetWalkthroughReplay() {
  useWalkthroughStore.getState().requestReplay();
}

function useScreenFocused(): boolean {
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, [])
  );
  return focused;
}

export function BudgetWalkthrough() {
  const { colors, fonts } = useTheme();
  const reduceMotion = useReducedMotion();
  const isFocused = useScreenFocused();
  const step = useWalkthroughStore((state) => state.step);
  const setStep = useWalkthroughStore((state) => state.setStep);
  const [hasSeen, setHasSeen] = useState<boolean>(true);
  const [ready, setReady] = useState(false);
  const [reservePlayId, setReservePlayId] = useState(0);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(storageKey)
      .then((seen) => {
        if (!mounted) return;
        setHasSeen(Boolean(seen));
      })
      .catch(() => {
        if (mounted) setHasSeen(false);
      })
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
      useWalkthroughStore.getState().setStep(null);
    };
  }, []);

  function dismiss() {
    setStep(null);
    setHasSeen(true);
    void AsyncStorage.setItem(storageKey, "seen").catch(() => {});
  }

  function handleNext() {
    if (step === null) return;
    if (step === steps.length - 1) {
      dismiss();
      return;
    }
    if (step === 1) {
      // Increment only when the user taps "Reserve ₹2,000" so Back -> Reserve replays once,
      // while incidental rerenders do not restart the one-shot animation.
      setReservePlayId((n) => n + 1);
    }
    setStep(step + 1);
  }

  if (!ready) return null;

  if (step === null) {
    if (hasSeen) return null;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Try a practice budget"
        onPress={() => setStep(0)}
        style={[styles.launch, { backgroundColor: colors.surface, borderColor: colors.border }]}
      >
        <View style={[styles.launchIcon, { backgroundColor: colors.primary + "16" }]}>
          <BookOpen size={16} color={colors.primary} />
        </View>
        <View style={styles.launchTextWrap}>
          <Text style={[styles.launchTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
            Try a practice budget
          </Text>
          <Text style={[styles.launchSubtitle, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
            4 quick steps to see how spendable balance works
          </Text>
        </View>
        <ArrowRight size={16} color={colors.primary} />
      </Pressable>
    );
  }

  const current = steps[step];

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.row}>
        <Text style={{ color: colors.primary, fontFamily: fonts.bold }}>
          Practice budget · {step + 1}/{steps.length}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Skip walkthrough" onPress={dismiss} style={styles.link}>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium }}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.progress}>
        {steps.map((item, i) => (
          <View
            key={item.title}
            style={[styles.segment, { backgroundColor: i <= step ? colors.primary : colors.border }]}
          />
        ))}
      </View>

      {/* Step 0: one opening illustration; Step 2 (after Reserve ₹2,000): one-shot coins into rent envelope */}
      {step === 0 ? (
        <View accessible={false} importantForAccessibility="no-hide-descendants">
          <Image
            source={PRACTICE_INTRO_ASSET}
            contentFit="contain"
            accessible={false}
            style={styles.illustration}
          />
        </View>
      ) : step === 2 ? (
        <View accessible={false} importantForAccessibility="no-hide-descendants">
          <Image
            key={`reserve-coins-${reservePlayId}-${reduceMotion ? "still" : "anim"}`}
            source={reduceMotion ? RESERVE_COINS_STILL : RESERVE_COINS_ANIMATED}
            autoplay={!reduceMotion && isFocused}
            contentFit="contain"
            accessible={false}
            style={styles.illustration}
          />
        </View>
      ) : null}

      <View accessibilityLiveRegion="polite" accessible>
        <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>{current.title}</Text>
        <Text style={[styles.body, { color: colors.textSecondary, fontFamily: fonts.regular }]}>{current.body}</Text>
        <View style={[styles.balance, { backgroundColor: colors.surfaceElevated }]}>
          <Text style={{ color: colors.textSecondary, fontFamily: fonts.medium }}>Practice spendable</Text>
          <Text style={[{ color: colors.text, fontFamily: fonts.bold }, styles.tabular]}>
            {formatMoney(current.available)}
          </Text>
        </View>
      </View>

      <View style={styles.buttons}>
        {step > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => setStep(step - 1)} style={styles.link}>
            <Text style={{ color: colors.text, fontFamily: fonts.semibold }}>Back</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={current.action}
          onPress={handleNext}
          style={[styles.primary, { backgroundColor: colors.primary }]}
        >
          <Text style={{ color: colors.onPrimary, fontFamily: fonts.bold }}>{current.action}</Text>
          <ArrowRight color={colors.onPrimary} size={16} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 18, paddingBottom: 18, paddingTop: 6, borderWidth: 1, borderRadius: 20, gap: 12 },
  launch: {
    minHeight: 56,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  launchIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  launchTextWrap: {
    flex: 1,
    gap: 2,
  },
  launchTitle: {
    fontSize: 14,
  },
  launchSubtitle: {
    fontSize: 12,
  },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  link: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center" },
  progress: { flexDirection: "row", gap: 4 },
  segment: { flex: 1, height: 3, borderRadius: 3 },
  illustration: {
    width: "100%",
    height: 112,
    borderRadius: 14,
  },
  title: { fontSize: 20, letterSpacing: -0.4 },
  body: { fontSize: 14, lineHeight: 20, marginTop: 4 },
  balance: { marginTop: 12, padding: 12, borderRadius: 12, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 6 },
  tabular: { fontVariant: ["tabular-nums"] },
  buttons: { flexDirection: "row", gap: 12, alignItems: "center" },
  primary: { flex: 1, minHeight: 46, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
});

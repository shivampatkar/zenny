import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, LayoutChangeEvent, TextInput, Modal, ScrollView } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useTheme } from "@/theme";
import { Screen } from "@/components/Screen";
import { PressableScale } from "@/components/PressableScale";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Skeleton } from "@/components/Skeleton";
import { useAccounts } from "@/features/accounts/hooks";
import { AccountsCarousel } from "@/features/accounts/components/AccountsCarousel";
import { AddAccountModal } from "@/features/accounts/components/AddAccountModal";
import { RecentTransactionsSection } from "@/features/transactions/components/RecentTransactionsSection";
import { useSpendable } from "@/features/reserves/hooks";
import { useLedgerStore } from "@/features/ledgers/store";
import { usePendingCount } from "@/features/capture/hooks";
import { formatMoney } from "@/lib/money";
import { startOfDay, startOfWeek, startOfMonth } from "date-fns";
import { BudgetWalkthrough } from "@/features/home/components/BudgetWalkthrough";
import { useTransactions } from "@/features/transactions/hooks";
import { getGreeting } from "@/lib/dates";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Landmark,
  Plus,
  Settings,
  Zap,
  type LucideIcon,
} from "lucide-react-native";

type Period = "today" | "week" | "month";

const PERIOD_OPTIONS: { id: Period; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
];

const HERO_RADIUS = 24;
const STAGGER_MS = 70;

const enter = (index: number) => FadeInDown.delay(index * STAGGER_MS).duration(380).easing(Easing.out(Easing.cubic));

/* ---------------------------------- Hero ---------------------------------- */

interface HeroCardProps {
  isLoading: boolean;
  spendablePaise: number;
  safeTodayPaise: number;
  totalPaise: number;
  totalReservedPaise: number;
  onPress: () => void;
}

const HeroCard: React.FC<HeroCardProps> = ({
  isLoading,
  spendablePaise,
  safeTodayPaise,
  totalPaise,
  totalReservedPaise,
  onPress,
}) => {
  const { fonts, heroGradient } = useTheme();
  const reduceMotion = useReducedMotion();
  const [hidden, setHidden] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [trackWidth, setTrackWidth] = useState(0);
  const progress = useSharedValue(0);

  const share = totalPaise > 0 ? Math.min(1, Math.max(0, spendablePaise / totalPaise)) : 0;

  React.useEffect(() => {
    if (isLoading) return;
    progress.set(
      reduceMotion ? share : withTiming(share, { duration: 900, easing: Easing.out(Easing.cubic) })
    );
  }, [isLoading, share, reduceMotion, progress]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (progress.get() - 1) * trackWidth }],
  }));

  const onLayout = (e: LayoutChangeEvent) => setSize(e.nativeEvent.layout);

  return (
    <View style={styles.hero} onLayout={onLayout}>
      {size.width > 0 ? (
        <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <LinearGradient id="heroFill" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={heroGradient.stops[0]} />
              <Stop offset="0.55" stopColor={heroGradient.stops[1]} />
              <Stop offset="1" stopColor={heroGradient.stops[2]} />
            </LinearGradient>
          </Defs>
          <Rect width={size.width} height={size.height} rx={HERO_RADIUS} fill="url(#heroFill)" />
          <Circle cx={size.width - 24} cy={20} r={92} fill={heroGradient.glow} />
          <Circle cx={size.width - 8} cy={size.height + 12} r={56} fill={heroGradient.glow} />
        </Svg>
      ) : null}

      <View style={styles.heroTopRow}>
        <Pressable
          onPress={onPress}
          hitSlop={8}
          style={styles.heroTitlePressable}
        >
          <Text style={[styles.heroLabel, { color: heroGradient.textMuted, fontFamily: fonts.bold }]}>
            Spendable money
          </Text>
          <ChevronRight size={14} color={heroGradient.textMuted} />
        </Pressable>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setHidden((h) => !h);
          }}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={hidden ? "Show balance" : "Hide balance"}
        >
          {hidden ? (
            <EyeOff size={18} color={heroGradient.textMuted} />
          ) : (
            <Eye size={18} color={heroGradient.textMuted} />
          )}
        </Pressable>
      </View>

      {isLoading ? (
        <Skeleton width={190} height={44} borderRadius={12} style={styles.heroSkeleton} />
      ) : hidden ? (
        <Text style={[styles.heroAmount, { color: heroGradient.text, fontFamily: fonts.extrabold }]}>
          ••••••
        </Text>
      ) : (
        <Pressable onPress={onPress}>
          <AnimatedNumber
            value={spendablePaise}
            animateChanges={false}
            style={[
              styles.heroAmount,
              { color: heroGradient.text, fontFamily: fonts.extrabold, fontVariant: ["tabular-nums"] },
            ]}
          />
        </Pressable>
      )}

      <PressableScale
        haptic
        onPress={onPress}
        style={[styles.safeChip, { backgroundColor: heroGradient.chip }]}
      >
        <Text style={[styles.safeLabel, { color: heroGradient.textMuted, fontFamily: fonts.medium }]}>
          Safe to spend today
        </Text>
        <Text
          style={[
            styles.safeValue,
            { color: heroGradient.text, fontFamily: fonts.bold, fontVariant: ["tabular-nums"] },
          ]}
        >
          {isLoading || hidden ? "••••" : formatMoney(safeTodayPaise)}
        </Text>
      </PressableScale>

      <Pressable onPress={onPress}>
        <View
          style={[styles.track, { backgroundColor: heroGradient.track }]}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        >
          <Animated.View style={[styles.fill, { backgroundColor: heroGradient.text }, fillStyle]} />
        </View>
        <Text style={[styles.trackCaption, { color: heroGradient.textMuted, fontFamily: fonts.medium }]}>
          {isLoading || hidden
            ? " "
            : totalReservedPaise > 0
            ? `${formatMoney(totalReservedPaise)} reserved for EMIs & goals · Tap for details`
            : `${Math.round(share * 100)}% of your ${formatMoney(totalPaise)} total balance is spendable`}
        </Text>
      </Pressable>
    </View>
  );
};

/* ------------------------------ Quick actions ----------------------------- */

interface QuickActionProps {
  label: string;
  Icon: LucideIcon;
  onPress: () => void;
}

const QuickAction: React.FC<QuickActionProps> = ({ label, Icon, onPress }) => {
  const { colors, fonts } = useTheme();
  return (
    <PressableScale haptic pressedScale={0.92} onPress={onPress} accessibilityLabel={label} style={styles.action}>
      <View style={[styles.actionCircle, { backgroundColor: colors.primary + "12" }]}>
        <Icon size={21} color={colors.primary} strokeWidth={2.2} />
      </View>
      <Text style={[styles.actionLabel, { color: colors.text, fontFamily: fonts.medium }]}>{label}</Text>
    </PressableScale>
  );
};

/* -------------------------------- Overview -------------------------------- */

interface StatTileProps {
  label: string;
  Icon: LucideIcon;
  iconColor: string;
  amountPaise: number;
  count: number;
}

const StatTile: React.FC<StatTileProps> = ({
  label,
  Icon,
  iconColor,
  amountPaise,
  count,
}) => {
  const { colors, fonts } = useTheme();

  return (
    <View style={[styles.tile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.tileLabelRow}>
        <Icon size={14} color={iconColor} strokeWidth={2.4} />
        <Text style={[styles.tileLabel, { color: colors.textSecondary, fontFamily: fonts.medium }]}>{label}</Text>
      </View>
      <AnimatedNumber
        value={amountPaise}
        duration={500}
        style={[styles.tileAmount, { color: colors.text, fontFamily: fonts.bold, fontVariant: ["tabular-nums"] }]}
      />
      <Text style={[styles.tileChange, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
        {count} {count === 1 ? "transaction" : "transactions"}
      </Text>
    </View>
  );
};

/* --------------------------------- Screen --------------------------------- */

export default function HomeScreen() {
  const { colors, fonts } = useTheme();
  const { data: accounts = [], isLoading } = useAccounts();
  const { summary: spendableSummary, isLoading: spendableLoading, isError: spendableFailed, refetch: reloadSpendable } = useSpendable();
  const [addAccountVisible, setAddAccountVisible] = useState(false);
  const [period, setPeriod] = useState<Period>("month");

  const activeAccounts = accounts.filter((a) => !a.is_archived);
  const totalPaise = activeAccounts.reduce((sum, a) => sum + (a.balance || 0), 0);
  const spendablePaise = spendableSummary
    ? spendableSummary.spendable
    : activeAccounts
        .filter((a) => a.include_in_spendable)
        .reduce((sum, a) => sum + (a.balance || 0), 0);
  const safeTodayPaise = spendableSummary ? spendableSummary.safe_today : 0;
  const totalReservedPaise = spendableSummary ? spendableSummary.total_reserved_hold : 0;
  const isHeroLoading = isLoading || spendableLoading;
  const pendingCount = usePendingCount();

  const transactions = useTransactions();
  const now = new Date();
  const start = period === "today" ? startOfDay(now) : period === "week" ? startOfWeek(now, { weekStartsOn: 1 }) : startOfMonth(now);
  const overview = { income: { amount: 0, count: 0 }, expense: { amount: 0, count: 0 } };
  for (const tx of transactions.data ?? []) {
    const occurred = Date.parse(tx.occurred_at);
    if (tx.status === "confirmed" && occurred >= start.getTime() && occurred <= now.getTime()
      && (tx.type === "income" || tx.type === "expense")) {
      overview[tx.type].amount += tx.amount;
      overview[tx.type].count++;
    }
  }

  const { scope, ledgers, select, add } = useLedgerStore();
  const activeLedger = ledgers.find(l => l.id === scope.ledgerId) ?? ledgers[0];
  const [choosing, setChoosing] = useState(false);
  const [name, setName] = useState("");
  const [bookError, setBookError] = useState("");
  const [busy, setBusy] = useState(false);
  async function choose(id?: string) {
    setBusy(true);
    try {
      if (id) await select(id);
      else await add(name);
      setName(""); setChoosing(false); setBookError("");
    } catch {
      setBookError("Couldn’t open this book. Try again.");
    } finally { setBusy(false); }
  }

  const headerLeft = (
    <>
      <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
        <Text style={[styles.avatarInitial, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
          z
        </Text>
      </View>
      <View>
        <Text style={[styles.greeting, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
          {getGreeting()}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={"Switch book, " + activeLedger.name} accessibilityState={{ expanded: choosing }} onPress={() => setChoosing(!choosing)} hitSlop={6} style={styles.nameRow}>
          <Text style={[styles.name, { color: colors.text, fontFamily: fonts.bold }]}>My budget</Text>
          <View style={[styles.ledgerBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text numberOfLines={1} style={[styles.ledgerBadgeText, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
              {activeLedger.name}
            </Text>
            <ChevronDown size={11} color={colors.textSecondary} />
          </View>
        </Pressable>
      </View>
    </>
  );

  const headerRight = (
    <PressableScale
      haptic
      onPress={() => router.push("/settings")}
      accessibilityLabel="Open settings"
      style={[styles.iconButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <Settings size={18} color={colors.text} />
    </PressableScale>
  );

  return (
    <Screen headerLeft={headerLeft} headerRight={headerRight} contentStyle={styles.content}>
      <Modal visible={choosing} transparent animationType="fade" onRequestClose={() => setChoosing(false)}>
        <View style={styles.bookBackdrop}>
          <ScrollView keyboardShouldPersistTaps="handled" style={[styles.bookSheet, { backgroundColor: colors.surface }]}
            contentContainerStyle={styles.bookChoices}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>Switch book</Text>
        {ledgers.map(l => <Pressable key={l.id} accessibilityRole="button" accessibilityState={{ selected: l.id === scope.ledgerId }}
          disabled={busy} style={{ paddingVertical: 12 }} onPress={() => void choose(l.id)}>
          <Text style={{ color: l.id === scope.ledgerId ? colors.primary : colors.text }}>{l.name}{l.id === scope.ledgerId ? "  ✓" : ""}</Text>
        </Pressable>)}
        <TextInput accessibilityLabel="New book name" placeholder="New book name" placeholderTextColor={colors.textSecondary}
          style={{ padding: 12, color: colors.text, backgroundColor: colors.surfaceElevated, borderRadius: 10 }} value={name} onChangeText={setName} />
        <Pressable accessibilityRole="button" disabled={busy || !name.trim()} onPress={() => void choose()} style={{ paddingVertical: 12 }}>
          <Text style={{ color: name.trim() ? colors.primary : colors.textSecondary }}>Create book</Text>
        </Pressable>
        {bookError ? <Text accessibilityRole="alert" style={{ color: colors.negative }}>{bookError}</Text> : null}
            <Pressable accessibilityRole="button" onPress={() => setChoosing(false)} style={{ paddingVertical: 12 }}>
              <Text style={{ color: colors.textSecondary }}>Close</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
      <BudgetWalkthrough />
      <Animated.View entering={enter(0)}>
        {spendableFailed ? <Pressable accessibilityRole="button" onPress={reloadSpendable} style={{ padding: 18 }}>
          <Text style={{ color: colors.primary }}>Balance unavailable · Retry</Text>
        </Pressable> : <HeroCard
          isLoading={isHeroLoading}
          spendablePaise={spendablePaise}
          safeTodayPaise={safeTodayPaise}
          totalPaise={totalPaise}
          totalReservedPaise={totalReservedPaise}
          onPress={() => router.push("/spendable" as any)}
        />}
      </Animated.View>

      {pendingCount > 0 ? (
        <Animated.View entering={enter(1)}>
          <PressableScale
            haptic
            onPress={() => router.push("/(tabs)/inbox")}
            style={[
              styles.pendingBanner,
              { backgroundColor: colors.positive + "15", borderColor: colors.positive + "40" },
            ]}
          >
            <View style={[styles.pendingBannerIcon, { backgroundColor: colors.positive }]}>
              <Zap size={14} color="#FFFFFF" strokeWidth={2.6} />
            </View>
            <View style={styles.pendingBannerTextWrap}>
              <Text style={[styles.pendingBannerTitle, { color: colors.text, fontFamily: fonts.semibold }]}>
                {pendingCount} new {pendingCount === 1 ? "transaction" : "transactions"} captured
              </Text>
              <Text style={[styles.pendingBannerSubtitle, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
                Tap to review & approve with 1 swipe
              </Text>
            </View>
            <ChevronRight size={16} color={colors.textSecondary} />
          </PressableScale>
        </Animated.View>
      ) : null}

      <Animated.View entering={enter(pendingCount > 0 ? 2 : 1)} style={[styles.actionsRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <QuickAction label="Expense" Icon={Plus} onPress={() => router.push({ pathname: "/add", params: { type: "expense" } })} />
        <QuickAction label="Income" Icon={ArrowDownLeft} onPress={() => router.push({ pathname: "/add", params: { type: "income" } })} />
        <QuickAction label="Transfer" Icon={ArrowLeftRight} onPress={() => router.push({ pathname: "/add", params: { type: "transfer" } })} />
        <QuickAction label="Add bank" Icon={Landmark} onPress={() => setAddAccountVisible(true)} />
      </Animated.View>

      <Animated.View entering={enter(2)} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: fonts.bold }]}>Cash flow</Text>
        </View>
        <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={setPeriod} />
        {transactions.isLoading ? <Skeleton height={86} /> : transactions.isError ? (
          <Pressable accessibilityRole="button" onPress={() => void transactions.refetch()}>
            <Text style={{ color: colors.primary }}>Cash flow unavailable · Retry</Text>
          </Pressable>
        ) : <View style={styles.tilesRow}>
          <StatTile
            label="Income"
            Icon={ArrowDownLeft}
            iconColor={colors.positive}
            amountPaise={overview.income.amount}
            count={overview.income.count}
          />
          <StatTile
            label="Expenses"
            Icon={ArrowUpRight}
            iconColor={colors.negative}
            amountPaise={overview.expense.amount}
            count={overview.expense.count}
          />
        </View>}
      </Animated.View>

      <Animated.View entering={enter(3)}>
        <AccountsCarousel
          accounts={accounts}
          isLoading={isLoading}
          onAddAccount={() => setAddAccountVisible(true)}
          onSelectAccount={() => router.push("/balance-correction")}
        />
      </Animated.View>

      <Animated.View entering={enter(4)}>
        <RecentTransactionsSection />
      </Animated.View>

      <AddAccountModal visible={addAccountVisible} onClose={() => setAddAccountVisible(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  bookBackdrop: { flex: 1, padding: 24, backgroundColor: "rgba(0,0,0,0.50)", justifyContent: "center", alignItems: "center" },
  bookSheet: { flexGrow: 0, width: "100%", maxWidth: 420, maxHeight: "80%", borderRadius: 20 },
  bookChoices: { padding: 20, gap: 6 },
  content: {
    gap: 24,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontSize: 24,
  },
  greeting: {
    fontSize: 12,
    lineHeight: 16,
  },
  name: {
    fontSize: 16,
    lineHeight: 22,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ledgerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  ledgerBadgeText: {
    maxWidth: 88,
    fontSize: 10,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },

  hero: {
    borderRadius: HERO_RADIUS,
    padding: 22,
    gap: 14,
    overflow: "hidden",
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroTitlePressable: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  heroLabel: {
    fontSize: 14,
  },
  heroAmount: {
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -1,
    padding: 0,
  },
  heroSkeleton: {
    marginVertical: 2,
  },
  safeChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  safeLabel: {
    fontSize: 12,
  },
  safeValue: {
    fontSize: 13,
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  fill: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 3,
  },
  trackCaption: {
    fontSize: 11,
    marginTop: 8,
  },

  actionsRow: {
    flexDirection: "row",
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  action: {
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  actionCircle: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  actionLabel: {
    fontSize: 12,
  },

  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 20,
  },
  tilesRow: {
    flexDirection: "row",
    gap: 12,
  },
  tile: {
    flex: 1,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 6,
  },
  tileLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  tileLabel: {
    fontSize: 12,
  },
  tileAmount: {
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  tileChange: {
    fontSize: 11,
  },
  pendingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 4,
    marginBottom: 4,
  },
  pendingBannerIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  pendingBannerTextWrap: {
    flex: 1,
  },
  pendingBannerTitle: {
    fontSize: 14,
  },
  pendingBannerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
});

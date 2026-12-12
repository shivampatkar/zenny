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
import { MonthlyBudgetsSection } from "@/features/budgets/components/MonthlyBudgetsSection";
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
          accessibilityRole="button"
          accessibilityLabel="Safe to spend today, open spendable breakdown"
          style={styles.heroTitlePressable}
        >
          <Text style={[styles.heroLabel, { color: heroGradient.textMuted, fontFamily: fonts.bold }]}>
            Safe to spend today
          </Text>
          <ChevronRight size={14} color={heroGradient.textMuted} />
        </Pressable>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setHidden((h) => !h);
          }}
          hitSlop={8}
          style={styles.eyeButton}
          accessibilityRole="button"
          accessibilityLabel={hidden ? "Show balances" : "Hide balances"}
        >
          {hidden ? (
            <EyeOff size={18} color={heroGradient.textMuted} />
          ) : (
            <Eye size={18} color={heroGradient.textMuted} />
          )}
        </Pressable>
      </View>

      {isLoading ? (
        <Skeleton width={190} height={42} borderRadius={12} style={styles.heroSkeleton} />
      ) : hidden ? (
        <Text
          accessibilityRole="text"
          accessibilityLabel="Safe to spend today, balance hidden"
          style={[styles.heroAmount, { color: heroGradient.text, fontFamily: fonts.extrabold }]}
        >
          ••••••
        </Text>
      ) : (
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Safe to spend today ${formatMoney(safeTodayPaise)}`}
        >
          <AnimatedNumber
            value={safeTodayPaise}
            animateChanges={true}
            accessibilityLabel={`Safe to spend today ${formatMoney(safeTodayPaise)}`}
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
        accessibilityRole="button"
        accessibilityLabel={
          isLoading || hidden
            ? "Spendable balance, hidden"
            : `Spendable balance ${formatMoney(spendablePaise)}${spendablePaise < 0 ? ", deficit" : ""}`
        }
        style={[styles.safeChip, { backgroundColor: heroGradient.chip }]}
      >
        <Text style={[styles.safeLabel, { color: heroGradient.textMuted, fontFamily: fonts.medium }]}>
          Spendable balance
        </Text>
        <Text
          style={[
            styles.safeValue,
            {
              color: !isLoading && !hidden && spendablePaise < 0 ? "#FCA5A5" : heroGradient.text,
              fontFamily: fonts.bold,
              fontVariant: ["tabular-nums"],
            },
          ]}
        >
          {isLoading || hidden ? "••••" : formatMoney(spendablePaise)}
        </Text>
        {!isLoading && !hidden && spendablePaise < 0 ? (
          <View style={styles.deficitPill}>
            <Text style={[styles.deficitPillText, { fontFamily: fonts.bold }]}>Deficit</Text>
          </View>
        ) : null}
      </PressableScale>

      <Pressable onPress={onPress} accessible={false}>
        <View
          style={[styles.track, { backgroundColor: heroGradient.track }]}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        >
          <Animated.View style={[styles.fill, { backgroundColor: heroGradient.text }, fillStyle]} />
        </View>
        <Text style={[styles.trackCaption, { color: heroGradient.textMuted, fontFamily: fonts.medium }]}>
          {isLoading
            ? " "
            : hidden
            ? "Balances hidden · Tap eye to show"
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
  emphasized?: boolean;
}

const QuickAction: React.FC<QuickActionProps> = ({ label, Icon, onPress, emphasized = false }) => {
  const { colors, fonts } = useTheme();
  return (
    <PressableScale
      haptic
      pressedScale={0.92}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      containerStyle={styles.actionSlot}
      style={styles.action}
    >
      <View
        style={[
          styles.actionCircle,
          emphasized
            ? { backgroundColor: colors.primary }
            : { backgroundColor: colors.primary + "12" },
        ]}
      >
        <Icon size={21} color={emphasized ? colors.onPrimary : colors.primary} strokeWidth={emphasized ? 2.5 : 2.2} />
      </View>
      <Text
        numberOfLines={2}
        style={[
          styles.actionLabel,
          {
            color: emphasized ? colors.primary : colors.text,
            fontFamily: emphasized ? fonts.bold : fonts.medium,
          },
        ]}
      >
        {label}
      </Text>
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
    <View style={styles.headerLeftWrap}>
      <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
        <Text style={[styles.avatarInitial, { color: colors.onPrimary, fontFamily: fonts.bold }]}>
          z
        </Text>
      </View>
      <View style={styles.headerBookWrap}>
        <Text style={[styles.greeting, { color: colors.textSecondary, fontFamily: fonts.medium }]}>
          {getGreeting()}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Switch book, " + activeLedger.name}
          accessibilityState={{ expanded: choosing }}
          onPress={() => setChoosing(!choosing)}
          hitSlop={6}
          style={styles.nameRow}
        >
          <Text numberOfLines={2} style={[styles.name, { color: colors.text, fontFamily: fonts.bold }]}>
            {activeLedger.name}
          </Text>
          <ChevronDown size={16} color={colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );

  const headerRight = (
    <PressableScale
      haptic
      onPress={() => router.push("/settings")}
      accessibilityRole="button"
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
      <Animated.View entering={enter(0)}>
        {spendableFailed ? (
          <View style={[styles.heroErrorCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.heroErrorTitle, { color: colors.text, fontFamily: fonts.bold }]}>
              Balance unavailable
            </Text>
            <Text style={[styles.heroErrorSub, { color: colors.textSecondary, fontFamily: fonts.regular }]}>
              Couldn’t load your balances for this book.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading balance"
              onPress={reloadSpendable}
              style={[styles.retryButton, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: colors.onPrimary, fontFamily: fonts.bold }}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <HeroCard
            isLoading={isHeroLoading}
            spendablePaise={spendablePaise}
            safeTodayPaise={safeTodayPaise}
            totalPaise={totalPaise}
            totalReservedPaise={totalReservedPaise}
            onPress={() => router.push("/spendable" as any)}
          />
        )}
      </Animated.View>

      <Animated.View entering={enter(1)} style={[styles.actionsRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <QuickAction emphasized label="Expense" Icon={Plus} onPress={() => router.push({ pathname: "/add", params: { type: "expense" } })} />
        <QuickAction label="Income" Icon={ArrowDownLeft} onPress={() => router.push({ pathname: "/add", params: { type: "income" } })} />
        <QuickAction label="Transfer" Icon={ArrowLeftRight} onPress={() => router.push({ pathname: "/add", params: { type: "transfer" } })} />
        <QuickAction label="Add account" Icon={Landmark} onPress={() => setAddAccountVisible(true)} />
      </Animated.View>

      <BudgetWalkthrough />

      {pendingCount > 0 ? (
        <Animated.View entering={enter(2)}>
          <PressableScale
            haptic
            onPress={() => router.push("/(tabs)/inbox")}
            accessibilityRole="button"
            accessibilityLabel={`${pendingCount} new ${pendingCount === 1 ? "transaction" : "transactions"} captured, tap to review`}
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

      <Animated.View entering={enter(pendingCount > 0 ? 3 : 2)}>
        <MonthlyBudgetsSection />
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
    gap: 18,
  },
  headerLeftWrap: {
    flex: 1,
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerBookWrap: {
    flex: 1,
    flexShrink: 1,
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
    fontSize: 17,
    lineHeight: 22,
    flexShrink: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 26,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },

  hero: {
    borderRadius: HERO_RADIUS,
    padding: 18,
    gap: 10,
    overflow: "hidden",
  },
  heroErrorCard: {
    borderRadius: HERO_RADIUS,
    borderWidth: 1,
    padding: 20,
    gap: 8,
    alignItems: "flex-start",
  },
  heroErrorTitle: {
    fontSize: 17,
  },
  heroErrorSub: {
    fontSize: 13,
  },
  retryButton: {
    marginTop: 4,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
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
    minHeight: 28,
  },
  eyeButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "flex-end",
    justifyContent: "center",
    marginRight: -6,
  },
  heroLabel: {
    fontSize: 14,
  },
  heroAmount: {
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -1,
    padding: 0,
  },
  heroSkeleton: {
    marginVertical: 2,
  },
  safeChip: {
    flexDirection: "row",
    flexWrap: "wrap",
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
  deficitPill: {
    backgroundColor: "rgba(248, 113, 113, 0.22)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  deficitPillText: {
    color: "#FECACA",
    fontSize: 10,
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
    paddingHorizontal: 8,
    gap: 4,
  },
  actionSlot: {
    flex: 1,
    minWidth: 0,
  },
  action: {
    alignItems: "center",
    gap: 8,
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
    textAlign: "center",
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

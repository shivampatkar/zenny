import { Category } from "@/features/categories/types";
import { getMonthKey } from "@/features/reserves/spendable";
import { sortTransactionsNewestFirst } from "@/features/transactions/filters";
import { Transaction } from "@/features/transactions/types";

export interface CategorySpend {
  category_id: string;
  category_name: string;
  category_color: string;
  category_icon: string;
  total_spent: number; // in integer paise
  percentage: number; // 0 to 100
  transaction_count: number;
}

export interface MonthlyCashFlow {
  total_income: number; // in integer paise
  total_expenses: number; // in integer paise
  net_savings: number; // in integer paise
  savings_rate_pct: number;
}

export interface RecurringSubscription {
  id: string;
  name: string;
  category_id: string;
  amount: number; // in integer paise
  frequency: string;
  last_paid_date: string;
  color: string;
}

export interface WeeklyDayActivity {
  dateKey: string; // Local "YYYY-MM-DD"
  dayShort: string; // "Mon".."Sun"
  dayNumber: number;
  fullDateLabel: string; // e.g. "Wednesday, 9 Dec"
  totalPaise: number;
  transactions: Transaction[];
}

export interface WeeklyActivitySummary {
  weekStart: Date;
  weekEnd: Date;
  rangeLabel: string;
  weekTotalPaise: number;
  days: WeeklyDayActivity[];
}

const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const FULL_DAYS = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
] as const;
const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

export function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getWeekStartMonday(date: Date = new Date()): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

export function shiftWeekStart(weekStart: Date, deltaWeeks: number): Date {
  const copy = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate());
  copy.setDate(copy.getDate() + deltaWeeks * 7);
  return copy;
}

export function formatWeekRangeLabel(weekStart: Date): string {
  const start = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate());
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const startStr = `${start.getDate()} ${SHORT_MONTHS[start.getMonth()]}`;
  const endStr = `${end.getDate()} ${SHORT_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
  if (start.getFullYear() !== end.getFullYear()) {
    return `${startStr} ${start.getFullYear()} – ${endStr}`;
  }
  return `${startStr} – ${endStr}`;
}

function matchesLocalMonth(occurredAt: string, monthKey: string): boolean {
  if (!monthKey) return true;
  const parsed = new Date(occurredAt);
  if (Number.isNaN(parsed.getTime())) return false;
  return getMonthKey(parsed) === monthKey;
}

/**
 * Computes monthly income, expenses, net savings, and savings rate using local calendar dates.
 */
export function computeMonthlyCashFlow(
  transactions: Transaction[],
  monthKey: string = getMonthKey()
): MonthlyCashFlow {
  const monthTxs = transactions.filter(
    (t) => t.status === "confirmed" && matchesLocalMonth(t.occurred_at, monthKey)
  );

  let totalIncome = 0;
  let totalExpenses = 0;

  for (const t of monthTxs) {
    if (t.type === "income") {
      totalIncome += t.amount;
    } else if (t.type === "expense") {
      totalExpenses += t.amount;
    }
  }

  const netSavings = totalIncome - totalExpenses;
  const savingsRatePct =
    totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

  return {
    total_income: totalIncome,
    total_expenses: totalExpenses,
    net_savings: netSavings,
    savings_rate_pct: savingsRatePct,
  };
}

/**
 * Aggregates confirmed expenses by category (including uncategorised expenses)
 * in integer paise for the given local calendar month.
 */
export function computeCategoryBreakdown(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string = getMonthKey()
): CategorySpend[] {
  const categoryMap = new Map<string, Category>();
  for (const cat of categories) {
    categoryMap.set(cat.id, cat);
  }

  const monthExpenses = transactions.filter(
    (t) =>
      t.status === "confirmed" &&
      t.type === "expense" &&
      matchesLocalMonth(t.occurred_at, monthKey)
  );

  const totalExpensePaise = monthExpenses.reduce((sum, t) => sum + t.amount, 0);
  if (totalExpensePaise === 0) {
    return [];
  }

  const spendMap = new Map<string, { total: number; count: number }>();

  for (const t of monthExpenses) {
    const resolvedId =
      t.category_id && categoryMap.has(t.category_id) ? t.category_id : "uncategorised";
    const current = spendMap.get(resolvedId) || { total: 0, count: 0 };
    current.total += t.amount;
    current.count += 1;
    spendMap.set(resolvedId, current);
  }

  const results: CategorySpend[] = [];

  for (const [catId, data] of spendMap) {
    const cat = categoryMap.get(catId);
    const percentage = Math.round((data.total / totalExpensePaise) * 100);

    results.push({
      category_id: catId,
      category_name: cat ? cat.name : "Uncategorised",
      category_color: cat ? cat.color : "#64748B",
      category_icon: cat ? cat.icon : "Tag",
      total_spent: data.total,
      percentage,
      transaction_count: data.count,
    });
  }

  return results.sort((a, b) => b.total_spent - a.total_spent);
}

/**
 * Computes Monday–Sunday weekly confirmed expense totals and per-day transaction lists
 * using the local occurrence date of each transaction.
 */
export function computeWeeklyActivity(
  transactions: Transaction[],
  weekStartInput: Date = getWeekStartMonday()
): WeeklyActivitySummary {
  const weekStart = getWeekStartMonday(weekStartInput);
  const weekEnd = new Date(
    weekStart.getFullYear(),
    weekStart.getMonth(),
    weekStart.getDate() + 6,
    23,
    59,
    59,
    999
  );

  const days: WeeklyDayActivity[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i);
    return {
      dateKey: getLocalDateKey(d),
      dayShort: SHORT_DAYS[i],
      dayNumber: d.getDate(),
      fullDateLabel: `${FULL_DAYS[i]}, ${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`,
      totalPaise: 0,
      transactions: [],
    };
  });

  const dayMap = new Map<string, WeeklyDayActivity>(days.map((d) => [d.dateKey, d]));

  for (const tx of sortTransactionsNewestFirst(transactions)) {
    if (tx.status !== "confirmed" || tx.type !== "expense") continue;
    const occurred = new Date(tx.occurred_at);
    if (Number.isNaN(occurred.getTime())) continue;
    const bucket = dayMap.get(getLocalDateKey(occurred));
    if (!bucket) continue;
    bucket.totalPaise += tx.amount;
    bucket.transactions.push(tx);
  }

  const weekTotalPaise = days.reduce((sum, d) => sum + d.totalPaise, 0);

  return {
    weekStart,
    weekEnd,
    rangeLabel: formatWeekRangeLabel(weekStart),
    weekTotalPaise,
    days,
  };
}

/**
 * Identifies recurring monthly bills and subscriptions.
 */
export function detectRecurringSubscriptions(
  transactions: Transaction[]
): RecurringSubscription[] {
  const recurringKeywords = [
    "netflix",
    "spotify",
    "youtube",
    "amazon prime",
    "prime video",
    "hotstar",
    "disney",
    "apple",
    "icloud",
    "gym",
    "wifi",
    "broadband",
    "airtel",
    "jio",
    "electricity",
    "rent",
    "subscription",
  ];

  const candidateMap = new Map<string, Transaction>();

  for (const t of transactions) {
    if (t.type !== "expense") continue;

    const desc = `${t.merchant || ""} ${t.note || ""}`.toLowerCase();
    const isCategoryMatch =
      t.category_id === "bills_utilities" || t.category_id === "entertainment";
    const isKeywordMatch = recurringKeywords.some((k) => desc.includes(k));

    if (isCategoryMatch || isKeywordMatch) {
      const key = (t.merchant || t.note || "Subscription").trim().toLowerCase();
      const existing = candidateMap.get(key);
      if (!existing || new Date(t.occurred_at) > new Date(existing.occurred_at)) {
        candidateMap.set(key, t);
      }
    }
  }

  const subscriptions: RecurringSubscription[] = [];

  for (const [key, t] of candidateMap) {
    subscriptions.push({
      id: `rec-${t.id}`,
      name: t.merchant || t.note || key,
      category_id: t.category_id || "bills_utilities",
      amount: t.amount,
      frequency: "Monthly",
      last_paid_date: t.occurred_at,
      color: t.category_id === "entertainment" ? "#C084FC" : "#60A5FA",
    });
  }

  return subscriptions.sort((a, b) => b.amount - a.amount);
}

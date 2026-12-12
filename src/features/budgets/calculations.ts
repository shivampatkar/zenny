import { Category } from "@/features/categories/types";
import { getMonthKey } from "@/features/reserves/spendable";
import { Transaction } from "@/features/transactions/types";
import { formatMoney } from "@/lib/money";
import { BudgetProgress, BudgetThresholdState, CategoryBudget } from "./types";

const MONTH_KEY_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isValidMonthKey(month: string): boolean {
  return MONTH_KEY_RE.test(month);
}

/**
 * Sums confirmed expenses in integer paise for a given book, category, and local calendar month.
 * Transfers, pending captures, adjustments, and income (including refunds) do not count.
 */
export function calculateCategorySpentPaise(
  transactions: Transaction[],
  ledgerId: string,
  categoryId: string,
  monthKey: string
): number {
  let totalPaise = 0;

  for (const tx of transactions) {
    if (tx.status !== "confirmed") continue;
    if (tx.type !== "expense") continue;
    if (tx.category_id !== categoryId) continue;
    if (tx.ledger_id && tx.ledger_id !== ledgerId) continue;

    const occurred = new Date(tx.occurred_at);
    if (Number.isNaN(occurred.getTime())) continue;
    if (getMonthKey(occurred) !== monthKey) continue;

    totalPaise += tx.amount;
  }

  return totalPaise;
}

/**
 * Evaluates threshold state, display strings, and capped bar width using exact integer-paise math.
 */
export function evaluateBudgetProgress(
  budget: CategoryBudget,
  category: Category,
  transactions: Transaction[],
  ledgerId: string
): BudgetProgress {
  const limitPaise = budget.limit_amount;
  const spentPaise = calculateCategorySpentPaise(
    transactions,
    ledgerId,
    budget.category_id,
    budget.month
  );

  const remainingPaise = limitPaise - spentPaise;
  const overPaise = Math.max(0, spentPaise - limitPaise);
  const percentage = limitPaise > 0 ? Math.round((spentPaise * 100) / limitPaise) : 0;
  const barWidthPct = limitPaise > 0 ? Math.min(100, (spentPaise / limitPaise) * 100) : 0;

  let state: BudgetThresholdState;
  let headlineText: string;
  let statusLabel: string | null = null;

  if (spentPaise > limitPaise) {
    state = "over";
    headlineText = `${category.name} · ${formatMoney(overPaise)} over budget`;
    statusLabel = "Over budget";
  } else if (spentPaise === limitPaise) {
    state = "at_limit";
    headlineText = `${category.name} · ${formatMoney(0)} left`;
    statusLabel = "Limit reached";
  } else if (spentPaise * 5 >= limitPaise * 4) {
    // 80% <= spent < 100% checked via integer multiplication (5 * spent >= 4 * limit)
    state = "approaching";
    headlineText = `${category.name} · ${formatMoney(remainingPaise)} left`;
    statusLabel = "Approaching limit";
  } else {
    state = "normal";
    headlineText = `${category.name} · ${formatMoney(remainingPaise)} left`;
  }

  const detailText = `${formatMoney(spentPaise)} spent of ${formatMoney(limitPaise)}`;

  return {
    budget,
    category,
    spentPaise,
    limitPaise,
    remainingPaise,
    overPaise,
    percentage,
    barWidthPct,
    state,
    headlineText,
    detailText,
    statusLabel,
  };
}

/**
 * Builds monthly budget cards for the active book and month, sorted by highest usage first.
 */
export function buildMonthlyBudgetProgress(
  budgets: CategoryBudget[],
  categories: Category[],
  transactions: Transaction[],
  ledgerId: string
): BudgetProgress[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  return budgets
    .map((budget) => {
      const category: Category = categoryMap.get(budget.category_id) ?? {
        id: budget.category_id,
        name: "Category",
        type: "expense",
        icon: "Tag",
        color: "#64748B",
        is_default: false,
      };
      return evaluateBudgetProgress(budget, category, transactions, ledgerId);
    })
    .sort((a, b) => {
      const ratioA = a.limitPaise > 0 ? a.spentPaise / a.limitPaise : 0;
      const ratioB = b.limitPaise > 0 ? b.spentPaise / b.limitPaise : 0;
      if (ratioB !== ratioA) return ratioB - ratioA;
      return a.category.name.localeCompare(b.category.name);
    });
}

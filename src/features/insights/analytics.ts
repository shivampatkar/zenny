import { Category } from "@/features/categories/types";
import { Transaction } from "@/features/transactions/types";
import { getMonthKey } from "@/features/reserves/spendable";

export interface CategorySpend {
  category_id: string;
  category_name: string;
  category_color: string;
  category_icon: string;
  total_spent: number; // in paise
  percentage: number; // 0 to 100
  transaction_count: number;
}

export interface MonthlyCashFlow {
  total_income: number; // in paise
  total_expenses: number; // in paise
  net_savings: number; // in paise
  savings_rate_pct: number;
}

export interface RecurringSubscription {
  id: string;
  name: string;
  category_id: string;
  amount: number; // in paise
  frequency: string;
  last_paid_date: string;
  color: string;
}

/**
 * Computes monthly income, expenses, net savings, and savings rate.
 */
export function computeMonthlyCashFlow(
  transactions: Transaction[],
  monthKey: string = getMonthKey()
): MonthlyCashFlow {
  const monthTxs = transactions.filter(
    (t) => t.status === "confirmed" && t.occurred_at.startsWith(monthKey)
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
 * Aggregates expenses by category and computes percentages and visual colors.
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
      t.occurred_at.startsWith(monthKey)
  );

  const totalExpensePaise = monthExpenses.reduce((sum, t) => sum + t.amount, 0);
  if (totalExpensePaise === 0) {
    return [];
  }

  const spendMap = new Map<
    string,
    { total: number; count: number }
  >();

  for (const t of monthExpenses) {
    const catId = t.category_id || "others";
    const current = spendMap.get(catId) || { total: 0, count: 0 };
    current.total += t.amount;
    current.count += 1;
    spendMap.set(catId, current);
  }

  const results: CategorySpend[] = [];

  for (const [catId, data] of spendMap) {
    const cat = categoryMap.get(catId);
    const percentage = Math.round((data.total / totalExpensePaise) * 100);

    results.push({
      category_id: catId,
      category_name: cat ? cat.name : "Others",
      category_color: cat ? cat.color : "#64748B",
      category_icon: cat ? cat.icon : "MoreHorizontal",
      total_spent: data.total,
      percentage,
      transaction_count: data.count,
    });
  }

  // Rank by total spent descending
  return results.sort((a, b) => b.total_spent - a.total_spent);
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

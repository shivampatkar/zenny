import { Category } from "@/features/categories/types";
import { getMonthKey } from "@/features/reserves/spendable";
import { formatRelativeDate } from "@/lib/dates";
import { DateGroupedTransactions, Transaction, TransactionType } from "./types";

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

export interface TransactionFilterCriteria {
  ledgerId?: string;
  search?: string;
  month?: string; // "all" or "YYYY-MM"
  categoryId?: string; // "all" or category ID
  type?: TransactionType | "all";
  status?: "confirmed" | "pending" | "all";
}

export type FlatTransactionListItem =
  | { kind: "header"; key: string; label: string }
  | { kind: "item"; key: string; transaction: Transaction };

/** Formats a "YYYY-MM" month key into a short readable label like "Dec 2026". */
export function formatMonthKeyLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split("-");
  const monthIdx = Number(monthStr) - 1;
  if (!yearStr || Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return monthKey;
  }
  return `${SHORT_MONTHS[monthIdx]} ${yearStr}`;
}

/** Shifts a "YYYY-MM" month key by delta months (e.g. -1 or +1). */
export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yearStr, monthStr] = monthKey.split("-");
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  if (Number.isNaN(year) || Number.isNaN(monthIdx)) {
    return getMonthKey(new Date());
  }
  const d = new Date(year, monthIdx + deltaMonths, 1);
  return getMonthKey(d);
}

/** Sorts transactions newest-first by occurrence date without mutating the input array. */
export function sortTransactionsNewestFirst(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    const diff = Date.parse(b.occurred_at) - Date.parse(a.occurred_at);
    if (!Number.isNaN(diff) && diff !== 0) return diff;
    return b.occurred_at.localeCompare(a.occurred_at);
  });
}

/** Returns unique local calendar month keys ("YYYY-MM") sorted newest first. */
export function getAvailableTransactionMonths(
  transactions: Transaction[],
  extraMonth?: string
): string[] {
  const months = new Set<string>();
  for (const tx of transactions) {
    const parsed = new Date(tx.occurred_at);
    if (!Number.isNaN(parsed.getTime())) {
      months.add(getMonthKey(parsed));
    }
  }
  if (extraMonth && extraMonth !== "all") {
    months.add(extraMonth);
  }
  return Array.from(months).sort((a, b) => b.localeCompare(a));
}

/**
 * Filters transactions using all active criteria simultaneously.
 * Uses local calendar month for month matching and case-insensitive search.
 */
export function filterTransactions(
  transactions: Transaction[],
  categories: Category[],
  criteria: TransactionFilterCriteria
): Transaction[] {
  const categoryNameById = new Map<string, string>();
  for (const cat of categories) {
    categoryNameById.set(cat.id, cat.name.toLowerCase());
  }

  const query = (criteria.search ?? "").trim().toLowerCase();
  const monthFilter = criteria.month && criteria.month !== "all" ? criteria.month : null;
  const categoryFilter = criteria.categoryId && criteria.categoryId !== "all" ? criteria.categoryId : null;
  const typeFilter = criteria.type && criteria.type !== "all" ? criteria.type : null;
  const statusFilter = criteria.status && criteria.status !== "all" ? criteria.status : null;

  const filtered = transactions.filter((tx) => {
    if (criteria.ledgerId && tx.ledger_id && tx.ledger_id !== criteria.ledgerId) {
      return false;
    }
    if (typeFilter && tx.type !== typeFilter) {
      return false;
    }
    if (statusFilter && tx.status !== statusFilter) {
      return false;
    }
    if (categoryFilter) {
      if (categoryFilter === "uncategorised") {
        if (tx.category_id && categoryNameById.has(tx.category_id)) {
          return false;
        }
      } else if (tx.category_id !== categoryFilter) {
        return false;
      }
    }
    if (monthFilter) {
      const occurredDate = new Date(tx.occurred_at);
      if (Number.isNaN(occurredDate.getTime()) || getMonthKey(occurredDate) !== monthFilter) {
        return false;
      }
    }
    if (query) {
      const merchant = (tx.merchant ?? "").toLowerCase();
      const note = (tx.note ?? "").toLowerCase();
      const catName = tx.category_id ? categoryNameById.get(tx.category_id) ?? "" : "";
      if (!merchant.includes(query) && !note.includes(query) && !catName.includes(query)) {
        return false;
      }
    }
    return true;
  });

  return sortTransactionsNewestFirst(filtered);
}

/** Groups the top N newest transactions by local calendar day for Home's Recent activity. */
export function getRecentGroupedTransactions(
  transactions: Transaction[],
  limit = 5
): DateGroupedTransactions[] {
  const recent = sortTransactionsNewestFirst(transactions).slice(0, limit);
  const groups: Record<string, Transaction[]> = {};

  for (const tx of recent) {
    const label = formatRelativeDate(tx.occurred_at);
    if (!groups[label]) {
      groups[label] = [];
    }
    groups[label].push(tx);
  }

  return Object.entries(groups).map(([dateLabel, items]) => ({
    dateLabel,
    dateKey: dateLabel,
    transactions: items,
  }));
}

/** Flattens sorted transactions with local calendar day headers for virtualized FlatList rendering. */
export function flattenGroupedTransactions(transactions: Transaction[]): FlatTransactionListItem[] {
  const sorted = sortTransactionsNewestFirst(transactions);
  const items: FlatTransactionListItem[] = [];
  let lastLabel = "";

  for (const tx of sorted) {
    const label = formatRelativeDate(tx.occurred_at);
    if (label !== lastLabel) {
      lastLabel = label;
      items.push({ kind: "header", key: `hdr-${label}`, label });
    }
    items.push({ kind: "item", key: tx.id, transaction: tx });
  }

  return items;
}

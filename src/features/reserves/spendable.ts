import { Account } from "@/features/accounts/types";
import {
  Reserve,
  ReservePayment,
  SpendableBreakdownItem,
  SpendableSummary,
} from "./types";

/**
 * Returns month string key formatted as "YYYY-MM" (e.g. "2026-10")
 */
export function getMonthKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

/**
 * Returns the total number of days in the specified month
 */
export function getDaysInMonth(year: number, monthZeroIndexed: number): number {
  return new Date(year, monthZeroIndexed + 1, 0).getDate();
}

/**
 * Computes how much should be held for a given reserve during the current calendar month.
 */
export function calculateReserveMonthlyHold(
  reserve: Reserve,
  now: Date = new Date()
): number {
  if (!reserve.active) {
    return 0;
  }

  // EMIs require the full monthly amount
  if (reserve.kind === "emi") {
    return reserve.monthly_amount ?? 0;
  }

  // Emergency funds hold the committed recurring monthly addition
  if (reserve.kind === "emergency") {
    return reserve.monthly_amount ?? 0;
  }

  // Goals: Prorate remaining target across remaining months
  if (reserve.kind === "goal") {
    const target = reserve.target_amount ?? 0;
    const remainingNeeded = Math.max(0, target - reserve.saved_amount);

    if (remainingNeeded === 0) {
      return 0;
    }

    if (reserve.target_date) {
      const targetDate = new Date(reserve.target_date);
      const monthsLeft =
        (targetDate.getFullYear() - now.getFullYear()) * 12 +
        (targetDate.getMonth() - now.getMonth()) +
        1;

      if (monthsLeft <= 1) {
        return remainingNeeded;
      }

      return Math.ceil(remainingNeeded / monthsLeft);
    }

    // Default to monthly_amount if set, otherwise remainingNeeded
    return reserve.monthly_amount ?? remainingNeeded;
  }

  return 0;
}

export interface CalculateSpendableParams {
  accounts: Account[];
  reserves: Reserve[];
  payments: ReservePayment[];
  now?: Date;
}

/**
 * Pure calculation engine for Spendable Money & Safe-to-Spend Daily Allowance.
 */
export function calculateSpendableSummary({
  accounts,
  reserves,
  payments,
  now = new Date(),
}: CalculateSpendableParams): SpendableSummary {
  const currentMonth = getMonthKey(now);
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const currentDay = now.getDate();
  const daysLeft = Math.max(1, daysInMonth - currentDay + 1);

  // 1. Total liquid balance from spendable-eligible accounts
  const totalIncludedBalance = accounts
    .filter((acc) => acc.include_in_spendable && !acc.is_archived)
    .reduce((sum, acc) => sum + acc.balance, 0);

  // 2. Compute individual reserve holds & payments
  const items: SpendableBreakdownItem[] = reserves
    .filter((r) => r.active)
    .map((reserve) => {
      const monthlyHold = calculateReserveMonthlyHold(reserve, now);

      const paidThisMonth = payments
        .filter((p) => p.reserve_id === reserve.id && p.month === currentMonth)
        .reduce((sum, p) => sum + p.amount, 0);

      const remainingHold = Math.max(0, monthlyHold - paidThisMonth);
      const isFullyPaid = monthlyHold > 0 && remainingHold === 0;

      return {
        reserve,
        monthly_hold: monthlyHold,
        paid_this_month: paidThisMonth,
        remaining_hold: remainingHold,
        is_fully_paid: isFullyPaid,
      };
    });

  // 3. Total active hold still remaining to be reserved this month
  const totalReservedHold = items.reduce(
    (sum, item) => sum + item.remaining_hold,
    0
  );

  // 4. Spendable balance (can go negative if user committed more than their balances)
  const spendable = totalIncludedBalance - totalReservedHold;

  // 5. Daily safe-to-spend allowance
  const safeToday = spendable > 0 ? Math.floor(spendable / daysLeft) : 0;

  return {
    spendable,
    safe_today: safeToday,
    total_included_balance: totalIncludedBalance,
    total_reserved_hold: totalReservedHold,
    days_in_month: daysInMonth,
    current_day: currentDay,
    days_left: daysLeft,
    items,
  };
}

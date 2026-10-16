import { Account } from "@/features/accounts/types";
import {
  calculateReserveMonthlyHold,
  calculateSpendableSummary,
  getDaysInMonth,
  getMonthKey,
} from "./spendable";
import { Reserve, ReservePayment } from "./types";

describe("Spendable Math Engine", () => {
  const mockAccounts: Account[] = [
    {
      id: "kotak-1",
      user_id: "u1",
      ledger_id: "l1",
      name: "Kotak Bank",
      type: "bank",
      last4: "1234",
      opening_balance: 10000000,
      balance: 10000000, // ₹1,00,000
      include_in_spendable: true,
      is_archived: false,
      created_at: "2026-01-01",
    },
    {
      id: "cash-1",
      user_id: "u1",
      ledger_id: "l1",
      name: "Cash",
      type: "cash",
      last4: null,
      opening_balance: 2000000,
      balance: 2000000, // ₹20,000
      include_in_spendable: true,
      is_archived: false,
      created_at: "2026-01-01",
    },
    {
      id: "fd-1",
      user_id: "u1",
      ledger_id: "l1",
      name: "Fixed Deposit",
      type: "savings",
      last4: "9999",
      opening_balance: 50000000,
      balance: 50000000, // ₹5,00,000 (excluded)
      include_in_spendable: false,
      is_archived: false,
      created_at: "2026-01-01",
    },
  ];

  const mockReserves: Reserve[] = [
    {
      id: "res-emi",
      user_id: "u1",
      ledger_id: "l1",
      kind: "emi",
      name: "iPhone EMI",
      target_amount: null,
      saved_amount: 0,
      monthly_amount: 500000, // ₹5,000
      due_day: 5,
      target_date: null,
      active: true,
      created_at: "2026-01-01",
    },
    {
      id: "res-emergency",
      user_id: "u1",
      ledger_id: "l1",
      kind: "emergency",
      name: "Emergency Fund",
      target_amount: 30000000,
      saved_amount: 5000000,
      monthly_amount: 1000000, // ₹10,000 / month
      due_day: null,
      target_date: null,
      active: true,
      created_at: "2026-01-01",
    },
    {
      id: "res-goal",
      user_id: "u1",
      ledger_id: "l1",
      kind: "goal",
      name: "Goa Trip",
      target_amount: 6000000, // ₹60,000 target
      saved_amount: 3000000, // ₹30,000 saved, ₹30,000 remaining
      monthly_amount: null,
      due_day: null,
      target_date: "2026-12-31", // Oct, Nov, Dec = 3 months
      active: true,
      created_at: "2026-01-01",
    },
  ];

  it("calculates month keys and days in month correctly", () => {
    const octDate = new Date(2026, 9, 16); // Oct 16, 2026
    expect(getMonthKey(octDate)).toBe("2026-10");
    expect(getDaysInMonth(2026, 9)).toBe(31); // October has 31 days
    expect(getDaysInMonth(2026, 1)).toBe(28); // Feb 2026 has 28 days
  });

  it("calculates monthly holds accurately for EMI, Emergency, and Goals", () => {
    const octDate = new Date(2026, 9, 16);

    // EMI
    expect(calculateReserveMonthlyHold(mockReserves[0], octDate)).toBe(500000); // ₹5,000

    // Emergency
    expect(calculateReserveMonthlyHold(mockReserves[1], octDate)).toBe(1000000); // ₹10,000

    // Goal: 30,000 needed across 3 months (Oct, Nov, Dec) = 10,000 / month
    expect(calculateReserveMonthlyHold(mockReserves[2], octDate)).toBe(1000000); // ₹10,000
  });

  it("computes spendable and safe-to-spend today with no payments made", () => {
    const oct16 = new Date(2026, 9, 16); // Day 16 of 31 -> 31 - 16 + 1 = 16 days left
    const summary = calculateSpendableSummary({
      accounts: mockAccounts,
      reserves: mockReserves,
      payments: [],
      now: oct16,
    });

    // Total included balance = Kotak (1,00,000) + Cash (20,000) = ₹1,20,000 = 12000000 paise
    expect(summary.total_included_balance).toBe(12000000);

    // Total reserves hold = EMI (5,000) + Emergency (10,000) + Goa (10,000) = ₹25,000 = 2500000 paise
    expect(summary.total_reserved_hold).toBe(2500000);

    // Spendable = 1,20,000 - 25,000 = ₹95,000 = 9500000 paise
    expect(summary.spendable).toBe(9500000);

    // Days left = 31 - 16 + 1 = 16 days
    expect(summary.days_left).toBe(16);

    // Safe today = 95,000 / 16 = 5,937.5 -> Math.floor = ₹5,937 (593750 paise)
    expect(summary.safe_today).toBe(Math.floor(9500000 / 16));
  });

  it("adjusts spendable when EMI is marked paid", () => {
    const oct16 = new Date(2026, 9, 16);
    const mockPayments: ReservePayment[] = [
      {
        id: "p1",
        user_id: "u1",
        reserve_id: "res-emi",
        month: "2026-10",
        amount: 500000, // ₹5,000 paid
        transaction_id: "tx-1",
        created_at: "2026-10-05",
      },
    ];

    const summary = calculateSpendableSummary({
      accounts: mockAccounts,
      reserves: mockReserves,
      payments: mockPayments,
      now: oct16,
    });

    const emiItem = summary.items.find((i) => i.reserve.id === "res-emi");
    expect(emiItem?.remaining_hold).toBe(0);
    expect(emiItem?.is_fully_paid).toBe(true);

    // Reserved hold reduced by ₹5,000 -> from 25,000 to 20,000
    expect(summary.total_reserved_hold).toBe(2000000);
    // Spendable increases from 95,000 to 1,00,000
    expect(summary.spendable).toBe(10000000);
  });

  it("handles negative spendable when reserves exceed total liquid balance", () => {
    const brokeAccounts: Account[] = [
      {
        id: "cash-1",
        user_id: "u1",
        ledger_id: "l1",
        name: "Cash",
        type: "cash",
        last4: null,
        opening_balance: 1000000,
        balance: 1000000, // ₹10,000 balance
        include_in_spendable: true,
        is_archived: false,
        created_at: "2026-01-01",
      },
    ];

    const oct16 = new Date(2026, 9, 16);
    const summary = calculateSpendableSummary({
      accounts: brokeAccounts,
      reserves: mockReserves, // Holds ₹25,000
      payments: [],
      now: oct16,
    });

    // 10,000 - 25,000 = -₹15,000
    expect(summary.spendable).toBe(-1500000);
    // Safe today cannot be negative
    expect(summary.safe_today).toBe(0);
  });
});

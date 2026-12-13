import {
  computeCategoryBreakdown,
  computeMonthlyCashFlow,
  computeWeeklyActivity,
  detectRecurringSubscriptions,
  getLocalDateKey,
  getWeekStartMonday,
} from "./analytics";
import { Category } from "@/features/categories/types";
import { Transaction } from "@/features/transactions/types";

describe("Insights Analytics Engine", () => {
  const mockCategories: Category[] = [
    {
      id: "food_dining",
      name: "Food & Dining",
      type: "expense",
      icon: "Utensils",
      color: "#F97316",
      is_default: true,
    },
    {
      id: "shopping",
      name: "Shopping",
      type: "expense",
      icon: "ShoppingBag",
      color: "#F472B6",
      is_default: true,
    },
    {
      id: "entertainment",
      name: "Entertainment",
      type: "expense",
      icon: "Gamepad2",
      color: "#C084FC",
      is_default: true,
    },
  ];

  const mockTransactions: Transaction[] = [
    {
      id: "tx-1",
      user_id: "u1",
      ledger_id: "l1",
      account_id: "a1",
      to_account_id: null,
      type: "income",
      direction: "in",
      amount: 10000000, // ₹1,00,000
      category_id: "salary",
      merchant: "Company",
      note: "October Salary",
      occurred_at: "2026-10-01T10:00:00Z",
      status: "confirmed",
      sources: ["manual"],
      upi_ref: null,
      created_at: "2026-10-01T10:00:00Z",
    },
    {
      id: "tx-2",
      user_id: "u1",
      ledger_id: "l1",
      account_id: "a1",
      to_account_id: null,
      type: "expense",
      direction: "out",
      amount: 3000000, // ₹30,000
      category_id: "food_dining",
      merchant: "Swiggy & Dining",
      note: "Groceries",
      occurred_at: "2026-10-05T12:00:00Z",
      status: "confirmed",
      sources: ["manual"],
      upi_ref: null,
      created_at: "2026-10-05T12:00:00Z",
    },
    {
      id: "tx-3",
      user_id: "u1",
      ledger_id: "l1",
      account_id: "a1",
      to_account_id: null,
      type: "expense",
      direction: "out",
      amount: 1000000, // ₹10,000
      category_id: "shopping",
      merchant: "Amazon",
      note: "Clothes",
      occurred_at: "2026-10-10T15:00:00Z",
      status: "confirmed",
      sources: ["manual"],
      upi_ref: null,
      created_at: "2026-10-10T15:00:00Z",
    },
    {
      id: "tx-4",
      user_id: "u1",
      ledger_id: "l1",
      account_id: "a1",
      to_account_id: null,
      type: "expense",
      direction: "out",
      amount: 64900, // ₹649
      category_id: "entertainment",
      merchant: "Netflix",
      note: "Monthly subscription",
      occurred_at: "2026-10-12T18:00:00Z",
      status: "confirmed",
      sources: ["manual"],
      upi_ref: null,
      created_at: "2026-10-12T18:00:00Z",
    },
  ];

  it("computes monthly cash flow and savings rate correctly", () => {
    const cashFlow = computeMonthlyCashFlow(mockTransactions, "2026-10");

    expect(cashFlow.total_income).toBe(10000000); // ₹1,00,000
    expect(cashFlow.total_expenses).toBe(4064900); // ₹40,649
    expect(cashFlow.net_savings).toBe(5935100); // ₹59,351
    expect(cashFlow.savings_rate_pct).toBe(59); // 59%
  });

  it("aggregates and ranks categories with exact percentages", () => {
    const breakdown = computeCategoryBreakdown(mockTransactions, mockCategories, "2026-10");

    expect(breakdown.length).toBe(3);
    // Food & Dining should be #1
    expect(breakdown[0].category_id).toBe("food_dining");
    expect(breakdown[0].total_spent).toBe(3000000);
    expect(breakdown[0].percentage).toBe(74); // 30,000 / 40,649 = 73.8% -> 74%

    // Shopping should be #2
    expect(breakdown[1].category_id).toBe("shopping");
    expect(breakdown[1].total_spent).toBe(1000000);
  });

  it("detects recurring subscriptions from keyword and category matches", () => {
    const recurring = detectRecurringSubscriptions(mockTransactions);

    expect(recurring.length).toBe(1);
    expect(recurring[0].name.toLowerCase()).toContain("netflix");
    expect(recurring[0].amount).toBe(64900);
    expect(recurring[0].frequency).toBe("Monthly");
  });

  it("includes uncategorised confirmed expenses in category breakdown totals", () => {
    const txsWithUncat: Transaction[] = [
      ...mockTransactions,
      {
        id: "tx-uncat",
        user_id: "u1",
        ledger_id: "l1",
        account_id: "a1",
        to_account_id: null,
        type: "expense",
        direction: "out",
        amount: 35100, // ₹351 -> total becomes ₹41,000
        category_id: null,
        merchant: "Local Stall",
        note: null,
        occurred_at: new Date(2026, 9, 15, 11, 0, 0).toISOString(),
        status: "confirmed",
        sources: ["manual"],
        upi_ref: null,
        created_at: new Date(2026, 9, 15, 11, 0, 0).toISOString(),
      },
    ];

    const breakdown = computeCategoryBreakdown(txsWithUncat, mockCategories, "2026-10");
    const uncat = breakdown.find((c) => c.category_id === "uncategorised");
    expect(uncat).toBeDefined();
    expect(uncat?.category_name).toBe("Uncategorised");
    expect(uncat?.total_spent).toBe(35100);
    const total = breakdown.reduce((s, c) => s + c.total_spent, 0);
    expect(total).toBe(4100000);
  });

  it("computes Monday-Sunday weekly activity with local occurrence dates and zero-spend days", () => {
    const monday = getWeekStartMonday(new Date(2026, 11, 9)); // Wed Dec 9, 2026 -> Mon Dec 7, 2026
    const wedStart = new Date(2026, 11, 9, 10, 0, 0);
    const wedEvening = new Date(2026, 11, 9, 20, 0, 0);

    const txs: Transaction[] = [
      {
        ...mockTransactions[1],
        id: "w1",
        amount: 25000, // ₹250
        occurred_at: wedStart.toISOString(),
      },
      {
        ...mockTransactions[1],
        id: "w2",
        amount: 40000, // ₹400
        occurred_at: wedEvening.toISOString(),
      },
      {
        ...mockTransactions[1],
        id: "w-pending",
        amount: 50000,
        status: "pending",
        occurred_at: wedEvening.toISOString(),
      },
    ];

    const weekly = computeWeeklyActivity(txs, monday);
    expect(weekly.days).toHaveLength(7);
    expect(weekly.days[0].dayShort).toBe("Mon");
    expect(weekly.days[6].dayShort).toBe("Sun");
    expect(weekly.weekTotalPaise).toBe(65000);

    const wedBucket = weekly.days.find((d) => d.dateKey === getLocalDateKey(wedStart));
    expect(wedBucket?.totalPaise).toBe(65000);
    expect(wedBucket?.transactions).toHaveLength(2);

    const monBucket = weekly.days[0];
    expect(monBucket.totalPaise).toBe(0);
    expect(monBucket.transactions).toHaveLength(0);
  });
});

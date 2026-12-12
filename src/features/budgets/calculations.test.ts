import { DEFAULT_CATEGORIES } from "@/features/categories/data";
import { Transaction } from "@/features/transactions/types";
import {
  buildMonthlyBudgetProgress,
  calculateCategorySpentPaise,
  evaluateBudgetProgress,
} from "./calculations";
import { CategoryBudget } from "./types";

const foodCat = DEFAULT_CATEGORIES.find((c) => c.id === "food_dining")!;

function makeBudget(limitPaise: number, overrides: Partial<CategoryBudget> = {}): CategoryBudget {
  return {
    id: "bgt-1",
    user_id: "local-user",
    ledger_id: "default-ledger",
    category_id: "food_dining",
    month: "2026-12",
    limit_amount: limitPaise,
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeTx(overrides: Partial<Transaction>): Transaction {
  return {
    id: "tx-" + Math.random().toString(36).slice(2),
    user_id: "local-user",
    ledger_id: "default-ledger",
    account_id: "acc-1",
    to_account_id: null,
    type: "expense",
    direction: "out",
    amount: 0,
    category_id: "food_dining",
    merchant: "Swiggy",
    note: null,
    occurred_at: new Date(2026, 11, 10, 12, 0, 0).toISOString(),
    status: "confirmed",
    sources: ["manual"],
    upi_ref: null,
    created_at: "2026-12-10T12:00:00.000Z",
    ...overrides,
  };
}

describe("Monthly category budget arithmetic & thresholds", () => {
  it("shows amount left first, updates with confirmed expenses, and ignores pending/transfers/adjustments/income/refunds", () => {
    const budget = makeBudget(500000); // ₹5,000
    const baseTxs: Transaction[] = [
      makeTx({ id: "t1", amount: 320000 }), // ₹3,200 confirmed Food expense
      makeTx({ id: "pending", amount: 25000, status: "pending" }), // ₹250 pending -> ignored
      makeTx({ id: "transfer", amount: 100000, type: "transfer", direction: null, to_account_id: "acc-2" }),
      makeTx({ id: "adjustment", amount: 50000, type: "adjustment" }),
      makeTx({ id: "refund", amount: 40000, type: "income", direction: "in", category_id: "food_dining" }),
      makeTx({
        id: "prev-month",
        amount: 90000,
        occurred_at: new Date(2026, 10, 30, 23, 59, 0).toISOString(),
      }),
      makeTx({ id: "other-book", amount: 150000, ledger_id: "ledger-family" }),
    ];

    const initial = evaluateBudgetProgress(budget, foodCat, baseTxs, "default-ledger");
    expect(initial.spentPaise).toBe(320000);
    expect(initial.remainingPaise).toBe(180000);
    expect(initial.state).toBe("normal");
    expect(initial.headlineText).toBe("Food & Dining · ₹1,800 left");
    expect(initial.detailText).toBe("₹3,200 spent of ₹5,000");

    // Adding a confirmed ₹250 expense reduces ₹1,800 left -> ₹1,550 left
    const afterConfirmed = evaluateBudgetProgress(
      budget,
      foodCat,
      [...baseTxs, makeTx({ id: "t2", amount: 25000 })],
      "default-ledger"
    );
    expect(afterConfirmed.remainingPaise).toBe(155000);
    expect(afterConfirmed.headlineText).toBe("Food & Dining · ₹1,550 left");
  });

  it("applies exact integer-paise threshold boundaries (<80%, 80% to <100%, 100%, >100%)", () => {
    const budget = makeBudget(500000); // ₹5,000

    const below80 = evaluateBudgetProgress(
      budget,
      foodCat,
      [makeTx({ amount: 399999 })],
      "default-ledger"
    );
    expect(below80.state).toBe("normal");

    const at80 = evaluateBudgetProgress(
      budget,
      foodCat,
      [makeTx({ amount: 400000 })],
      "default-ledger"
    );
    expect(at80.state).toBe("approaching");
    expect(at80.headlineText).toBe("Food & Dining · ₹1,000 left");

    const at100 = evaluateBudgetProgress(
      budget,
      foodCat,
      [makeTx({ amount: 500000 })],
      "default-ledger"
    );
    expect(at100.state).toBe("at_limit");
    expect(at100.headlineText).toBe("Food & Dining · ₹0 left");
    expect(at100.barWidthPct).toBe(100);

    const over = evaluateBudgetProgress(
      budget,
      foodCat,
      [makeTx({ amount: 525000 })], // ₹250 over ₹5,000
      "default-ledger"
    );
    expect(over.state).toBe("over");
    expect(over.overPaise).toBe(25000);
    expect(over.headlineText).toBe("Food & Dining · ₹250 over budget");
    expect(over.detailText).toBe("₹5,250 spent of ₹5,000");
    expect(over.barWidthPct).toBe(100);
  });

  it("counts confirmed expenses by local calendar month boundaries and keeps books isolated", () => {
    const localDecStart = new Date(2026, 11, 1, 0, 15, 0).toISOString();
    const localNovEnd = new Date(2026, 10, 30, 23, 45, 0).toISOString();

    const txs = [
      makeTx({ amount: 10000, occurred_at: localDecStart }),
      makeTx({ amount: 20000, occurred_at: localNovEnd }),
    ];

    expect(calculateCategorySpentPaise(txs, "default-ledger", "food_dining", "2026-12")).toBe(10000);
    expect(calculateCategorySpentPaise(txs, "default-ledger", "food_dining", "2026-11")).toBe(20000);

    const progress = buildMonthlyBudgetProgress(
      [makeBudget(100000)],
      DEFAULT_CATEGORIES,
      [makeTx({ amount: 50000, ledger_id: "ledger-family" })],
      "default-ledger"
    );
    expect(progress[0].spentPaise).toBe(0);
  });
});

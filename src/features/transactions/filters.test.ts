/* eslint-disable @typescript-eslint/no-require-imports */
import { DEFAULT_CATEGORIES } from "@/features/categories/data";
import { supabase } from "@/lib/supabase";
import { fetchTransactions } from "./api";
import {
  filterTransactions,
  flattenGroupedTransactions,
  getAvailableTransactionMonths,
  getRecentGroupedTransactions,
} from "./filters";
import { Transaction } from "./types";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

function makeTx(overrides: Partial<Transaction>): Transaction {
  return {
    id: overrides.id ?? "tx-" + Math.random().toString(36).slice(2),
    user_id: "local-user",
    ledger_id: "default-ledger",
    account_id: "acc-1",
    to_account_id: null,
    type: "expense",
    direction: "out",
    amount: 25000,
    category_id: "food_dining",
    merchant: "Swiggy",
    note: null,
    occurred_at: new Date(2026, 11, 10, 12, 0, 0).toISOString(),
    status: "confirmed",
    sources: ["manual"],
    upi_ref: null,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Transaction filters, grouping & cloud pagination", () => {
  it("caps Home recent activity at 5 entries while preserving day grouping and keeping all 7 reachable", () => {
    const txs = Array.from({ length: 7 }, (_, i) =>
      makeTx({
        id: `tx-${i + 1}`,
        merchant: `Merchant ${i + 1}`,
        occurred_at: new Date(2026, 11, 12 - Math.floor(i / 2), 14 - i, 0).toISOString(),
      })
    );

    const recentGroups = getRecentGroupedTransactions(txs, 5);
    const totalShownOnHome = recentGroups.reduce((sum, g) => sum + g.transactions.length, 0);
    expect(totalShownOnHome).toBe(5);
    expect(recentGroups[0].transactions[0].id).toBe("tx-1");

    const allInHistory = filterTransactions(txs, DEFAULT_CATEGORIES, {});
    expect(allInHistory).toHaveLength(7);
    expect(flattenGroupedTransactions(allInHistory).filter((x) => x.kind === "item")).toHaveLength(7);
  });

  it("filters case-insensitively across merchant, month, category, and isolates books", () => {
    const decFood = makeTx({
      id: "dec-food",
      ledger_id: "book-a",
      merchant: "Blue Tokai Coffee",
      category_id: "food_dining",
      occurred_at: new Date(2026, 11, 5, 9, 30).toISOString(),
    });
    const novFood = makeTx({
      id: "nov-food",
      ledger_id: "book-a",
      merchant: "Blue Tokai Coffee",
      category_id: "food_dining",
      occurred_at: new Date(2026, 10, 20, 18, 0).toISOString(),
    });
    const novTravel = makeTx({
      id: "nov-travel",
      ledger_id: "book-a",
      merchant: "Uber Auto",
      category_id: "transport",
      occurred_at: new Date(2026, 10, 22, 10, 0).toISOString(),
    });
    const otherBookSameMerchant = makeTx({
      id: "other-book",
      ledger_id: "book-b",
      merchant: "Blue Tokai Coffee",
      category_id: "food_dining",
      occurred_at: new Date(2026, 10, 20, 18, 0).toISOString(),
    });

    const all = [decFood, novFood, novTravel, otherBookSameMerchant];

    expect(getAvailableTransactionMonths([decFood, novFood])).toEqual(["2026-12", "2026-11"]);

    const matchedLastMonth = filterTransactions(all, DEFAULT_CATEGORIES, {
      ledgerId: "book-a",
      search: "BLUE tokai",
      month: "2026-11",
      categoryId: "food_dining",
    });
    expect(matchedLastMonth.map((t) => t.id)).toEqual(["nov-food"]);

    const bookBOnly = filterTransactions(all, DEFAULT_CATEGORIES, {
      ledgerId: "book-b",
      search: "blue tokai",
    });
    expect(bookBOnly.map((t) => t.id)).toEqual(["other-book"]);

    const uncatTx = makeTx({ id: "uncat-1", ledger_id: "book-a", category_id: null });
    const uncatMatch = filterTransactions([...all, uncatTx], DEFAULT_CATEGORIES, {
      ledgerId: "book-a",
      categoryId: "uncategorised",
    });
    expect(uncatMatch.map((t) => t.id)).toEqual(["uncat-1"]);
  });

  it("fetches all cloud pages via .range() so search covers older cloud history", async () => {
    const page1 = Array.from({ length: 1000 }, (_, i) => ({
      id: `p1-${i}`,
      user_id: "u1",
      ledger_id: "l1",
      account_id: "a1",
      to_account_id: null,
      type: "expense",
      direction: "out",
      amount: 10,
      category_id: "c1",
      merchant: `Page1-${i}`,
      merchant_key: null,
      note: null,
      occurred_at: "2026-12-01T10:00:00.000Z",
      status: "confirmed",
      sources: ["manual"],
      upi_ref: null,
      udhaar_entry_id: null,
      created_at: "2026-12-01T10:00:00.000Z",
      updated_at: "2026-12-01T10:00:00.000Z",
    }));
    const page2 = [
      {
        ...page1[0],
        id: "older-cloud-entry",
        merchant: "Older Cloud Cafe",
        amount: 42.5,
      },
    ];

    const rangeCalls: [number, number][] = [];
    const query: {
      select: jest.Mock;
      eq: jest.Mock;
      order: jest.Mock;
      range: jest.Mock;
      throwOnError: jest.Mock;
    } = {
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn((from: number, to: number) => {
        rangeCalls.push([from, to]);
        return query;
      }),
      throwOnError: jest
        .fn()
        .mockResolvedValueOnce({ data: page1 })
        .mockResolvedValueOnce({ data: page2 }),
    };

    jest.spyOn(supabase, "from").mockReturnValue(query as never);

    const rows = await fetchTransactions({ userId: "u1", ledgerId: "l1" });
    expect(rangeCalls).toEqual([
      [0, 999],
      [1000, 1999],
    ]);
    expect(rows).toHaveLength(1001);
    expect(rows[1000].id).toBe("older-cloud-entry");
    expect(rows[1000].amount).toBe(4250);
  });
});

/* eslint-disable @typescript-eslint/no-require-imports */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/lib/supabase";
import { deleteCategoryBudget, fetchCategoryBudgets, upsertCategoryBudget } from "./api";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

const bookA = { userId: null, ledgerId: "default-ledger" };
const bookB = { userId: null, ledgerId: "ledger-family" };
const cloudScope = { userId: "cloud-user", ledgerId: "cloud-book" };

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Category budgets persistence & book isolation", () => {
  it("persists one budget per book, category, and month locally, allows editing/deleting, and isolates books", async () => {
    const created = await upsertCategoryBudget(
      { category_id: "food_dining", month: "2026-12", limit_amount: 500000 },
      bookA
    );
    expect(created.limit_amount).toBe(500000);

    // Updating same book + category + month replaces the limit instead of duplicating
    const updated = await upsertCategoryBudget(
      { category_id: "food_dining", month: "2026-12", limit_amount: 650000 },
      bookA
    );
    expect(updated.id).toBe(created.id);
    expect(updated.limit_amount).toBe(650000);

    const bookABudgets = await fetchCategoryBudgets("2026-12", bookA);
    expect(bookABudgets).toHaveLength(1);
    expect(bookABudgets[0].limit_amount).toBe(650000);

    // Older / other book remains unaffected
    expect(await fetchCategoryBudgets("2026-12", bookB)).toEqual([]);
    expect(await fetchCategoryBudgets("2026-11", bookA)).toEqual([]);

    // Non-positive limit rejected
    await expect(
      upsertCategoryBudget({ category_id: "food_dining", month: "2026-12", limit_amount: 0 }, bookA)
    ).rejects.toThrow();

    await deleteCategoryBudget(created.id, bookA);
    expect(await fetchCategoryBudgets("2026-12", bookA)).toEqual([]);
  });

  it("scopes cloud budget reads and upserts to user_id and ledger_id in Supabase", async () => {
    const serverRow = {
      id: "cloud-bgt-1",
      user_id: cloudScope.userId,
      ledger_id: cloudScope.ledgerId,
      category_id: "cat-uuid-food",
      month: "2026-12",
      limit_amount: 5000,
      created_at: "2026-12-01T00:00:00.000Z",
      updated_at: "2026-12-01T00:00:00.000Z",
    };

    const query = {
      select: jest.fn().mockReturnThis(),
      upsert: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      single: jest.fn().mockReturnThis(),
      throwOnError: jest
        .fn()
        .mockResolvedValueOnce({ data: serverRow })
        .mockResolvedValueOnce({ data: [serverRow] }),
    };

    jest.spyOn(supabase, "from").mockReturnValue(query as never);

    const saved = await upsertCategoryBudget(
      { category_id: "cat-uuid-food", month: "2026-12", limit_amount: 500000 },
      cloudScope
    );
    expect(saved.limit_amount).toBe(500000);
    expect(query.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: cloudScope.userId,
        ledger_id: cloudScope.ledgerId,
        category_id: "cat-uuid-food",
        month: "2026-12",
        limit_amount: 5000,
      }),
      { onConflict: "user_id,ledger_id,category_id,month" }
    );

    const fetched = await fetchCategoryBudgets("2026-12", cloudScope);
    expect(fetched).toHaveLength(1);
    expect(fetched[0].limit_amount).toBe(500000);
    expect(query.eq).toHaveBeenCalledWith("user_id", cloudScope.userId);
    expect(query.eq).toHaveBeenCalledWith("ledger_id", cloudScope.ledgerId);
    expect(query.eq).toHaveBeenCalledWith("month", "2026-12");
  });
});

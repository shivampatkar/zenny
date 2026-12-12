import { supabase } from "@/lib/supabase";
import { toPaise } from "@/lib/money";
import { currentScope, LedgerScope } from "@/features/ledgers/store";
import { changeBook, readBook } from "@/features/ledgers/localBook";
import type { Database } from "@/types/database";
import { isValidMonthKey } from "./calculations";
import { CategoryBudget, UpsertCategoryBudgetInput } from "./types";

type Row = Database["public"]["Tables"]["category_budgets"]["Row"];

const fromCloud = (row: Row): CategoryBudget => ({
  ...row,
  limit_amount: toPaise(row.limit_amount),
});

export async function fetchCategoryBudgets(
  month: string,
  scope: LedgerScope = currentScope()
): Promise<CategoryBudget[]> {
  if (!isValidMonthKey(month)) {
    throw new Error("Invalid budget month.");
  }

  if (!scope.userId) {
    const book = await readBook(scope);
    return (book.budgets ?? []).filter(
      (b) => b.ledger_id === scope.ledgerId && b.month === month
    );
  }

  const { data } = await supabase
    .from("category_budgets")
    .select("*")
    .eq("user_id", scope.userId)
    .eq("ledger_id", scope.ledgerId)
    .eq("month", month)
    .order("created_at")
    .throwOnError();

  return (data ?? []).map(fromCloud);
}

export async function upsertCategoryBudget(
  input: UpsertCategoryBudgetInput,
  scope: LedgerScope = currentScope()
): Promise<CategoryBudget> {
  if (!input.category_id) {
    throw new Error("Choose an expense category.");
  }
  if (!isValidMonthKey(input.month)) {
    throw new Error("Choose a valid calendar month.");
  }
  if (!Number.isSafeInteger(input.limit_amount) || input.limit_amount <= 0) {
    throw new Error("Enter a positive budget limit.");
  }

  if (scope.userId) {
    const { data } = await supabase
      .from("category_budgets")
      .upsert(
        {
          user_id: scope.userId,
          ledger_id: scope.ledgerId,
          category_id: input.category_id,
          month: input.month,
          limit_amount: input.limit_amount / 100,
        },
        { onConflict: "user_id,ledger_id,category_id,month" }
      )
      .select("*")
      .single()
      .throwOnError();

    return fromCloud(data);
  }

  return changeBook(scope, (book) => {
    const list = book.budgets ?? (book.budgets = []);
    const existing = list.find(
      (b) =>
        b.ledger_id === scope.ledgerId &&
        b.category_id === input.category_id &&
        b.month === input.month
    );
    const nowIso = new Date().toISOString();

    if (existing) {
      existing.limit_amount = input.limit_amount;
      existing.updated_at = nowIso;
      return { ...existing };
    }

    const created: CategoryBudget = {
      id: "bgt-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
      user_id: "local-user",
      ledger_id: scope.ledgerId,
      category_id: input.category_id,
      month: input.month,
      limit_amount: input.limit_amount,
      created_at: nowIso,
      updated_at: nowIso,
    };
    list.push(created);
    return { ...created };
  });
}

export async function deleteCategoryBudget(
  id: string,
  scope: LedgerScope = currentScope()
): Promise<void> {
  if (scope.userId) {
    await supabase
      .from("category_budgets")
      .delete()
      .eq("user_id", scope.userId)
      .eq("ledger_id", scope.ledgerId)
      .eq("id", id)
      .select("id")
      .single()
      .throwOnError();
    return;
  }

  await changeBook(scope, (book) => {
    book.budgets = (book.budgets ?? []).filter((b) => b.id !== id);
  });
}

import { supabase } from "@/lib/supabase";
import { fetchAccounts } from "@/features/accounts/api";
import type { Account } from "@/features/accounts/types";
import { currentScope, LedgerScope } from "@/features/ledgers/store";
import { changeBook, readBook } from "@/features/ledgers/localBook";
import type { Database } from "@/types/database";
import type { Transaction, CreateTransactionInput } from "./types";

type Row = Database["public"]["Tables"]["transactions"]["Row"];
const fromCloud = (row: Row): Transaction => ({ ...row, amount: Math.round(row.amount * 100) });
const CLOUD_PAGE_SIZE = 1000;

export async function fetchTransactions(scope = currentScope()): Promise<Transaction[]> {
  if (!scope.userId) {
    return (await readBook(scope)).transactions.sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
  }

  const allRows: Row[] = [];
  let offset = 0;

  while (true) {
    let query = supabase
      .from("transactions")
      .select("*")
      .eq("user_id", scope.userId)
      .eq("ledger_id", scope.ledgerId)
      .order("occurred_at", { ascending: false });

    const supportsRange = typeof (query as { range?: unknown }).range === "function";
    if (supportsRange) {
      query = query.range(offset, offset + CLOUD_PAGE_SIZE - 1);
    }

    const { data } = await query.throwOnError();
    const page = data ?? [];
    allRows.push(...page);

    if (!supportsRange || page.length < CLOUD_PAGE_SIZE) {
      break;
    }
    offset += CLOUD_PAGE_SIZE;
  }

  return allRows.map(fromCloud);
}

function applyBalance(accounts: Account[], tx: Transaction, multiplier: number) {
  if (tx.status !== "confirmed") return;
  for (const account of accounts) {
    if (account.id === tx.account_id && tx.direction) {
      account.balance += tx.amount * multiplier * (tx.direction === "in" ? 1 : -1);
    } else if (tx.type === "transfer" && account.id === tx.to_account_id) {
      account.balance += tx.amount * multiplier;
    }
  }
}
type CaptureFields = { sources: string[]; upi_ref?: string | null };
async function insert(input: CreateTransactionInput, scope: LedgerScope, capture?: CaptureFields): Promise<Transaction> {
  if (!Number.isSafeInteger(input.amount) || !input.amount || (input.amount < 0 && input.type !== "adjustment"))
    throw new Error("Enter a valid amount.");
  const direction = input.type === "income" || (input.type === "adjustment" && input.amount > 0) ? "in"
    : ["expense", "transfer", "adjustment"].includes(input.type) ? "out" : null;
  const entry = {
    ...input, amount: Math.abs(input.amount), ledger_id: scope.ledgerId, direction: direction as Transaction["direction"],
    occurred_at: input.occurred_at ?? new Date().toISOString(),
    status: (capture ? "pending" : "confirmed") as Transaction["status"],
    sources: capture?.sources ?? ["manual"], upi_ref: capture?.upi_ref ?? null,
  };
  function validate(accounts: Account[]) {
    const available = (id?: string | null) => accounts.some(a => a.id === id && !a.is_archived);
    if (!available(input.account_id)) throw new Error("Choose an account in this book.");
    if (input.type === "transfer" && (!available(input.to_account_id) || input.account_id === input.to_account_id))
      throw new Error("Transfers need two different accounts in this book.");
  }
  if (scope.userId) {
    validate(await fetchAccounts(scope));
    const { data } = await supabase.from("transactions").insert({
      ...entry, amount: entry.amount / 100, user_id: scope.userId,
    }).select("*").single().throwOnError();
    return fromCloud(data);
  }
  return changeBook(scope, book => {
    validate(book.accounts);
    const tx = { ...entry, id: "tx-" + Date.now() + "-" + Math.random().toString(36).slice(2),
      user_id: "local-user", created_at: new Date().toISOString() };
    applyBalance(book.accounts, tx, 1);
    book.transactions.unshift(tx);
    return tx;
  });
}
export const createTransaction = (input: CreateTransactionInput, scope = currentScope()) => insert(input, scope);
export const createPendingTransaction = (input: Omit<CreateTransactionInput, "type"> & CaptureFields, scope = currentScope()) =>
  insert({ ...input, type: "expense" }, scope, input);

async function remove(id: string, pendingOnly: boolean, scope: LedgerScope) {
  if (scope.userId) {
    let query = supabase.from("transactions").delete().eq("user_id", scope.userId).eq("ledger_id", scope.ledgerId).eq("id", id);
    if (pendingOnly) query = query.eq("status", "pending");
    await query.select("id").single().throwOnError();
    return;
  }
  await changeBook(scope, book => {
    const index = book.transactions.findIndex(t => t.id === id && (!pendingOnly || t.status === "pending"));
    if (index < 0) return;
    applyBalance(book.accounts, book.transactions[index], -1);
    book.transactions.splice(index, 1);
  });
}
export const deleteTransaction = (id: string, scope = currentScope()) => remove(id, false, scope);
export const dismissPendingTransaction = (id: string, scope = currentScope()) => remove(id, true, scope);

type Patch = Partial<Pick<Transaction,"merchant" | "category_id" | "upi_ref" | "sources" | "occurred_at">>;
async function update(id: string, patch: Patch, confirm: boolean, scope: LedgerScope) {
  const changes = confirm ? { ...patch, status: "confirmed" as const } : patch;
  if (scope.userId) {
    let query = supabase.from("transactions").update(changes).eq("user_id", scope.userId)
      .eq("ledger_id", scope.ledgerId).eq("id", id);
    if (confirm) query = query.eq("status", "pending");
    const { data } = await query.select("*").single().throwOnError();
    return fromCloud(data);
  }
  return changeBook(scope, book => {
    const tx = book.transactions.find(t => t.id === id);
    if (!tx || (confirm && tx.status !== "pending")) return tx ?? null;
    Object.assign(tx, changes);
    if (confirm) applyBalance(book.accounts, tx, 1);
    return tx;
  });
}
export const updatePendingTransaction = (id: string, patch: Patch, scope = currentScope()) => update(id, patch, false, scope);
export const confirmPendingTransaction = (id: string, categoryId?: string | null, scope = currentScope()) =>
  update(id, categoryId === undefined ? {} : { category_id: categoryId }, true, scope);

import { supabase } from "@/lib/supabase";
import { Account, CreateAccountInput } from "./types";
import { toPaise } from "@/lib/money";
import { currentScope } from "@/features/ledgers/store";
import { changeBook, readBook } from "@/features/ledgers/localBook";

export const getLocalAccounts = async () => (await readBook(currentScope())).accounts;
export const saveLocalAccounts = async (accounts: Account[]) => changeBook(currentScope(), book => { book.accounts = accounts; });

export async function fetchAccounts(scope = currentScope()): Promise<Account[]> {
  if (!scope.userId) return (await readBook(scope)).accounts;
  const [accounts, balances] = await Promise.all([
    supabase.from("accounts").select("*").eq("user_id", scope.userId).eq("ledger_id", scope.ledgerId)
      .eq("is_archived", false).order("created_at").throwOnError(),
    supabase.from("account_balances").select("account_id,balance").eq("user_id", scope.userId)
      .eq("ledger_id", scope.ledgerId).throwOnError(),
  ]);
  const byAccount = new Map(balances.data.map(b => [b.account_id, b.balance]));
  return accounts.data.map(a => ({
    ...a, opening_balance: toPaise(a.opening_balance), balance: toPaise(byAccount.get(a.id) ?? a.opening_balance),
  }));
}
export async function createAccount(input: CreateAccountInput, scope = currentScope()): Promise<Account> {
  if (scope.userId) {
    const { data } = await supabase.from("accounts").insert({
      ...input, user_id: scope.userId, ledger_id: scope.ledgerId, opening_balance: input.opening_balance / 100,
    }).select("*").single().throwOnError();
    return { ...data, opening_balance: toPaise(data.opening_balance), balance: toPaise(data.opening_balance) };
  }
  return changeBook(scope, book => {
    const account = {
      ...input, id: "acc-" + Date.now() + "-" + book.accounts.length, user_id: "local-user", ledger_id: scope.ledgerId,
      balance: input.opening_balance, last4: input.last4 ?? null, include_in_spendable: input.include_in_spendable ?? true,
      created_at: new Date().toISOString(), is_archived: false,
    };
    book.accounts.push(account);
    return account;
  });
}

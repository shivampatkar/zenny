/* eslint-disable @typescript-eslint/no-require-imports */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAccount, fetchAccounts } from "@/features/accounts/api";
import { createTransaction, fetchTransactions } from "@/features/transactions/api";
import { supabase } from "@/lib/supabase";
import { useLedgerStore } from "./store";
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
const local = { userId: null, ledgerId: "default-ledger" };
const second = { userId: null, ledgerId: "ledger-family" };
const cloud = { userId: "cloud-user", ledgerId: "cloud-book" };
beforeEach(async () => { await AsyncStorage.clear(); });
afterEach(() => jest.restoreAllMocks());

it("restores the selected book and keeps its balances and activity separate", async () => {
  await useLedgerStore.getState().load(null);
  await useLedgerStore.getState().select(second.ledgerId);
  await useLedgerStore.getState().load(null);
  expect(useLedgerStore.getState().scope).toEqual(second);
  expect(await fetchTransactions(second)).toEqual([]);
  const cash = await createAccount({ name: "Cash", type: "cash", opening_balance: 10000 }, second);
  await Promise.all([1000, 2000].map(amount => createTransaction({ account_id: cash.id, type: "expense", amount }, second)));
  expect((await fetchAccounts(second))[0].balance).toBe(7000);
  expect(await fetchTransactions(second)).toHaveLength(2);
  await expect(createTransaction({ account_id: cash.id, amount: 500, type: "expense" }, local)).rejects.toThrow();
  expect((await fetchAccounts(local)).some(a => a.id === cash.id)).toBe(false);
});
function cloudTable(result: unknown, failure = false) {
  const q = {
    select: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(), order: jest.fn().mockReturnThis(),
    single: jest.fn().mockReturnThis(), insert: jest.fn().mockReturnThis(),
    throwOnError: failure ? jest.fn().mockRejectedValue(new Error("Write rejected")) : jest.fn().mockResolvedValue({ data: result }),
  };
  return q;
}
it("keeps an empty cloud ledger empty even when the device has transactions", async () => {
  const table = cloudTable([]);
  jest.spyOn(supabase, "from").mockReturnValue(table as never);
  expect((await fetchTransactions(local)).length).toBeGreaterThan(0);
  expect(await fetchTransactions(cloud)).toEqual([]);
  expect(table.eq).toHaveBeenCalledWith("ledger_id", cloud.ledgerId);
  expect(table.eq).toHaveBeenCalledWith("user_id", cloud.userId);
});
it.each([true, false])("uses the server result when saving a cloud expense (failure=%s)", async failure => {
  const account = { id: "bank", opening_balance: 10, is_archived: false };
  const tx = cloudTable({ id: "server-id", amount: 2.5 }, failure);
  jest.spyOn(supabase, "from").mockImplementation((table: string) => (
    table === "accounts" ? cloudTable([account]) : table === "account_balances" ? cloudTable([]) : tx
  ) as never);
  const save = createTransaction({ account_id: account.id, amount: 250, type: "expense" }, cloud);
  if (failure) await expect(save).rejects.toThrow("Write rejected");
  else await expect(save).resolves.toMatchObject({ id: "server-id", amount: 250 });
  expect(tx.insert).toHaveBeenCalledWith(expect.objectContaining({ ledger_id: cloud.ledgerId, user_id: cloud.userId, amount: 2.5 }));
  expect(await AsyncStorage.getAllKeys()).toEqual([]);
});

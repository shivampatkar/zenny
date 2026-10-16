/* eslint-disable @typescript-eslint/no-require-imports */
import { getLocalAccounts, saveLocalAccounts } from "@/features/accounts/api";
import { createTransaction, deleteTransaction } from "./api";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

describe("Transactions API & Balance Reconciliations", () => {
  beforeEach(async () => {
    // Reset test accounts
    await saveLocalAccounts([
      {
        id: "test-kotak",
        user_id: "test",
        ledger_id: "test",
        name: "Kotak Bank",
        type: "bank",
        last4: "9999",
        opening_balance: 100000, // ₹1,000
        balance: 100000,
        include_in_spendable: true,
        is_archived: false,
        created_at: new Date().toISOString(),
      },
      {
        id: "test-cash",
        user_id: "test",
        ledger_id: "test",
        name: "Cash",
        type: "cash",
        last4: null,
        opening_balance: 50000, // ₹500
        balance: 50000,
        include_in_spendable: true,
        is_archived: false,
        created_at: new Date().toISOString(),
      },
    ]);
  });

  it("decreases account balance when expense is created", async () => {
    await createTransaction({
      account_id: "test-kotak",
      type: "expense",
      amount: 25000, // ₹250
      category_id: "food_dining",
      note: "Lunch",
    });

    const accounts = await getLocalAccounts();
    const kotak = accounts.find((a) => a.id === "test-kotak");
    expect(kotak?.balance).toBe(75000); // ₹1000 - ₹250 = ₹750
  });

  it("increases account balance when income is created", async () => {
    await createTransaction({
      account_id: "test-kotak",
      type: "income",
      amount: 50000, // ₹500
      category_id: "salary",
      note: "Bonus",
    });

    const accounts = await getLocalAccounts();
    const kotak = accounts.find((a) => a.id === "test-kotak");
    expect(kotak?.balance).toBe(150000); // ₹1000 + ₹500 = ₹1500
  });

  it("handles bank-to-cash transfer across accounts", async () => {
    await createTransaction({
      account_id: "test-kotak",
      to_account_id: "test-cash",
      type: "transfer",
      amount: 20000, // ₹200
      note: "ATM cash withdrawal",
    });

    const accounts = await getLocalAccounts();
    const kotak = accounts.find((a) => a.id === "test-kotak");
    const cash = accounts.find((a) => a.id === "test-cash");

    expect(kotak?.balance).toBe(80000); // ₹1000 - ₹200 = ₹800
    expect(cash?.balance).toBe(70000); // ₹500 + ₹200 = ₹700
  });

  it("reverts account balance when transaction is deleted", async () => {
    const tx = await createTransaction({
      account_id: "test-kotak",
      type: "expense",
      amount: 30000, // ₹300
      note: "Grocery",
    });

    let accounts = await getLocalAccounts();
    let kotak = accounts.find((a) => a.id === "test-kotak");
    expect(kotak?.balance).toBe(70000);

    // Delete transaction
    await deleteTransaction(tx.id);

    accounts = await getLocalAccounts();
    kotak = accounts.find((a) => a.id === "test-kotak");
    expect(kotak?.balance).toBe(100000); // Reverted back to ₹1000
  });
});

import { generateTransactionsCsv } from "./csv";
import { Account } from "@/features/accounts/types";
import { Category } from "@/features/categories/types";
import { Transaction } from "@/features/transactions/types";

describe("CSV Export Generator", () => {
  const mockAccounts: Account[] = [
    {
      id: "acc-1",
      user_id: "u1",
      ledger_id: "l1",
      name: "Kotak Bank",
      type: "bank",
      last4: "1234",
      opening_balance: 100000,
      balance: 100000,
      include_in_spendable: true,
      is_archived: false,
      created_at: "2026-01-01",
    },
  ];

  const mockCategories: Category[] = [
    {
      id: "cat-1",
      name: "Food & Dining",
      type: "expense",
      icon: "Utensils",
      color: "#F97316",
      is_default: true,
    },
  ];

  const mockTransactions: Transaction[] = [
    {
      id: "tx-1",
      user_id: "u1",
      ledger_id: "l1",
      account_id: "acc-1",
      to_account_id: null,
      type: "expense",
      direction: "out",
      amount: 45000, // ₹450
      category_id: "cat-1",
      merchant: "Social, CyberHub", // contains comma
      note: 'Split "dinner" bill', // contains double quotes
      occurred_at: "2026-10-15T20:30:00Z",
      status: "confirmed",
      sources: ["manual"],
      upi_ref: null,
      created_at: "2026-10-15T20:30:00Z",
    },
  ];

  it("generates correct RFC 4180 headers and escaped content", () => {
    const csv = generateTransactionsCsv(mockTransactions, mockAccounts, mockCategories);
    const lines = csv.split("\n");

    expect(lines[0]).toBe(
      "Date,Time,Type,Category,Account,Amount (INR),Merchant,Note,Status"
    );

    expect(lines[1]).toContain('"2026-10-15"');
    expect(lines[1]).toContain('"Food & Dining"');
    expect(lines[1]).toContain('"Kotak Bank"');
    expect(lines[1]).toContain('"450.00"');
    // Verifies commas and escaped quotes:
    expect(lines[1]).toContain('"Social, CyberHub"');
    expect(lines[1]).toContain('"Split ""dinner"" bill"');
  });
});

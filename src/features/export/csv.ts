import { Account } from "@/features/accounts/types";
import { Category } from "@/features/categories/types";
import { Transaction } from "@/features/transactions/types";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

/**
 * Escapes CSV field value according to RFC 4180.
 */
function escapeCsvValue(val: string | number | null | undefined): string {
  if (val === null || val === undefined) {
    return '""';
  }
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return `"${str}"`;
}

/**
 * Pure generator to convert transactions array to CSV formatted string.
 */
export function generateTransactionsCsv(
  transactions: Transaction[],
  accounts: Account[],
  categories: Category[]
): string {
  const accountMap = new Map<string, string>();
  for (const acc of accounts) {
    accountMap.set(acc.id, acc.name);
  }

  const categoryMap = new Map<string, string>();
  for (const cat of categories) {
    categoryMap.set(cat.id, cat.name);
  }

  const headers = [
    "Date",
    "Time",
    "Type",
    "Category",
    "Account",
    "Amount (INR)",
    "Merchant",
    "Note",
    "Status",
  ];

  const rows: string[] = [headers.join(",")];

  for (const t of transactions) {
    const date = t.occurred_at ? t.occurred_at.slice(0, 10) : "";
    const time = t.occurred_at ? t.occurred_at.slice(11, 19) : "";
    const type = t.type;
    const categoryName = (t.category_id && categoryMap.get(t.category_id)) || "Uncategorized";
    const accountName = (t.account_id && accountMap.get(t.account_id)) || "Default Account";
    const amountInr = (t.amount / 100).toFixed(2);
    const merchant = t.merchant || "";
    const note = t.note || "";
    const status = t.status;

    rows.push(
      [
        escapeCsvValue(date),
        escapeCsvValue(time),
        escapeCsvValue(type),
        escapeCsvValue(categoryName),
        escapeCsvValue(accountName),
        escapeCsvValue(amountInr),
        escapeCsvValue(merchant),
        escapeCsvValue(note),
        escapeCsvValue(status),
      ].join(",")
    );
  }

  return rows.join("\n");
}

/**
 * Generates CSV and triggers native share dialog via expo-sharing.
 */
export async function shareTransactionsCsv(
  transactions: Transaction[],
  accounts: Account[],
  categories: Category[]
): Promise<void> {
  const csvContent = generateTransactionsCsv(transactions, accounts, categories);
  const fileName = `zenny_transactions_${new Date().toISOString().slice(0, 10)}.csv`;
  const filePath = `${FileSystem.cacheDirectory}${fileName}`;

  await FileSystem.writeAsStringAsync(filePath, csvContent, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(filePath, {
      mimeType: "text/csv",
      dialogTitle: "Export Zenny Transactions",
      UTI: "public.comma-separated-values-text",
    });
  }
}

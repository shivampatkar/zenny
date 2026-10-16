/* eslint-disable @typescript-eslint/no-require-imports */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NotificationCapture } from "modules/notification-capture";
import { drainAndProcessCaptures } from "./pipeline";
import {
  fetchTransactions,
  confirmPendingTransaction,
  dismissPendingTransaction,
} from "@/features/transactions/api";
import { getLocalAccounts, saveLocalAccounts } from "@/features/accounts/api";
import { getRawCaptures } from "./db";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

describe("Capture Pipeline End-to-End", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();

    // Setup base test accounts
    await saveLocalAccounts([
      {
        id: "test-kotak",
        user_id: "test",
        ledger_id: "default-ledger",
        name: "Kotak Bank",
        type: "bank",
        last4: "1234",
        opening_balance: 100000, // ₹1,000
        balance: 100000,
        include_in_spendable: true,
        is_archived: false,
        created_at: new Date().toISOString(),
      },
    ]);
  });

  it("drains Kotak SMS into pending inbox without modifying account balance until approved", async () => {
    // 1. Inject simulated SMS
    NotificationCapture.injectSimulatedCapture({
      source: "sms",
      sender: "AX-KOTAKB-S",
      body: "Sent Rs.250.00 from Kotak Bank A/c X1234 to Blue Tokai Coffee on 21-09-26. UPI Ref 888777666555.",
    });

    // 2. Drain pipeline
    const pipelineRes = await drainAndProcessCaptures();
    expect(pipelineRes.drainedCount).toBe(1);
    expect(pipelineRes.newPendingCount).toBe(1);

    // 3. Verify pending transaction created
    const txns = await fetchTransactions();
    const pendingTx = txns.find((t) => t.upi_ref === "888777666555");
    expect(pendingTx).toBeDefined();
    expect(pendingTx?.status).toBe("pending");
    expect(pendingTx?.amount).toBe(25000); // ₹250
    expect(pendingTx?.merchant).toBe("Blue Tokai Coffee");

    // 4. Verify balance is NOT deducted yet
    let accounts = await getLocalAccounts();
    expect(accounts[0].balance).toBe(100000); // Still ₹1,000

    // 5. User confirms pending transaction with category
    await confirmPendingTransaction(pendingTx!.id, "food_dining");

    // 6. Balance IS now deducted
    accounts = await getLocalAccounts();
    expect(accounts[0].balance).toBe(75000); // ₹1,000 - ₹250 = ₹750

    const updatedTxns = await fetchTransactions();
    const confirmedTx = updatedTxns.find((t) => t.id === pendingTx!.id);
    expect(confirmedTx?.status).toBe("confirmed");
    expect(confirmedTx?.category_id).toBe("food_dining");
  });

  it("merges incoming SMS and App notification into single pending transaction", async () => {
    const now = Date.now();

    // App notification arrives first
    NotificationCapture.injectSimulatedCapture({
      source: "app",
      sender: "com.msf.kbank.mobile",
      title: "₹1,200.00 paid to Shell Fuel Station",
      body: "Amount debited from XX1234. Check out details.",
      receivedAt: now,
    });

    // SMS arrives 5 seconds later with UPI Ref and truncated merchant
    NotificationCapture.injectSimulatedCapture({
      source: "sms",
      sender: "AX-KOTAKB-S",
      body: "Sent Rs.1,200.00 from Kotak Bank A/c X1234 to Shell Fuel Statio on 21-09-26. UPI Ref 112233445566.",
      receivedAt: now + 5000,
    });

    const pipelineRes = await drainAndProcessCaptures();
    expect(pipelineRes.drainedCount).toBe(2);
    expect(pipelineRes.newPendingCount).toBe(1);
    expect(pipelineRes.mergedCount).toBe(1);

    // Should only have 1 pending transaction with both sources merged!
    const txns = await fetchTransactions();
    const shellTx = txns.find((t) => t.amount === 120000 && t.status === "pending");
    expect(shellTx).toBeDefined();
    expect(shellTx?.merchant).toBe("Shell Fuel Station"); // Kept full name
    expect(shellTx?.upi_ref).toBe("112233445566"); // Kept UPI Ref from SMS
    expect(shellTx?.sources).toEqual(expect.arrayContaining(["app", "sms"]));
  });

  it("marks non-Kotak message as ignored", async () => {
    NotificationCapture.injectSimulatedCapture({
      source: "sms",
      sender: "VM-HDFCBK",
      body: "Rs 500 debited from HDFC a/c",
    });

    const pipelineRes = await drainAndProcessCaptures();
    expect(pipelineRes.drainedCount).toBe(1);
    expect(pipelineRes.ignoredCount).toBe(1);
    expect(pipelineRes.newPendingCount).toBe(0);

    const raw = await getRawCaptures("all");
    expect(raw[0].parse_status).toBe("ignored");
  });

  it("dismisses pending transaction without balance impact", async () => {
    NotificationCapture.injectSimulatedCapture({
      source: "sms",
      sender: "AX-KOTAKB-S",
      body: "Sent Rs.100.00 from Kotak Bank A/c X1234 to Random on 21-09-26. UPI Ref 998877112233.",
    });

    await drainAndProcessCaptures();
    let txns = await fetchTransactions();
    const pendingTx = txns.find((t) => t.upi_ref === "998877112233");
    expect(pendingTx).toBeDefined();

    await dismissPendingTransaction(pendingTx!.id);

    txns = await fetchTransactions();
    expect(txns.find((t) => t.id === pendingTx!.id)).toBeUndefined();

    const accounts = await getLocalAccounts();
    expect(accounts[0].balance).toBe(100000); // Untouched
  });
});

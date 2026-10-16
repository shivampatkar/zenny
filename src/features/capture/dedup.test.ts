import { findMatchingTransaction, DedupCandidate } from "./dedup";
import { ParsedTransaction } from "./types";

describe("Capture Deduplication Engine", () => {
  const BASE_TIME = 1790000000000;
  const BASE_ISO = new Date(BASE_TIME).toISOString();
  const THREE_MINS_LATER_ISO = new Date(BASE_TIME + 3 * 60 * 1000).toISOString();
  const TEN_MINS_LATER_ISO = new Date(BASE_TIME + 10 * 60 * 1000).toISOString();

  it("merges SMS arriving after App notification for same payment within 5 mins", () => {
    const existingAppTxn: DedupCandidate = {
      id: "pending-1",
      sources: ["app"],
      amount: 23400,
      direction: "out",
      last4: "1234",
      merchant: "Test Fuel Station",
      merchantKey: "test fuel station",
      upi_ref: null,
      occurred_at: BASE_ISO,
      status: "pending",
    };

    const incomingSms: ParsedTransaction = {
      source: "sms",
      amountPaise: 23400,
      direction: "out",
      last4: "1234",
      merchant: "Test Fuel Statio", // Truncated
      merchantKey: "test fuel statio",
      upiRef: "123456789012",
      date: "2026-09-21",
      occurredAt: THREE_MINS_LATER_ISO,
      rawText: "raw",
    };

    const result = findMatchingTransaction(incomingSms, [existingAppTxn]);
    expect(result.isMatch).toBe(true);
    expect(result.targetId).toBe("pending-1");
    expect(result.mergedData?.merchant).toBe("Test Fuel Station"); // Kept longer name
    expect(result.mergedData?.upi_ref).toBe("123456789012"); // Attached UPI Ref from SMS
    expect(result.mergedData?.sources).toEqual(expect.arrayContaining(["app", "sms"]));
    expect(result.mergedData?.occurred_at).toBe(BASE_ISO); // Earliest time
  });

  it("merges App arriving after SMS for same payment within 5 mins", () => {
    const existingSmsTxn: DedupCandidate = {
      id: "pending-2",
      sources: ["sms"],
      amount: 45000,
      direction: "out",
      last4: "1234",
      merchant: "Swiggy Bangalor",
      merchantKey: "swiggy bangalor",
      upi_ref: "999888777666",
      occurred_at: BASE_ISO,
      status: "pending",
    };

    const incomingApp: ParsedTransaction = {
      source: "app",
      amountPaise: 45000,
      direction: "out",
      last4: "1234",
      merchant: "Swiggy Bangalore",
      merchantKey: "swiggy bangalore",
      upiRef: null,
      occurredAt: THREE_MINS_LATER_ISO,
      rawText: "raw",
    };

    const result = findMatchingTransaction(incomingApp, [existingSmsTxn]);
    expect(result.isMatch).toBe(true);
    expect(result.targetId).toBe("pending-2");
    expect(result.mergedData?.merchant).toBe("Swiggy Bangalore");
    expect(result.mergedData?.upi_ref).toBe("999888777666");
    expect(result.mergedData?.sources).toEqual(expect.arrayContaining(["sms", "app"]));
  });

  it("merges based on identical UPI ref even if timestamps differ or confirmed", () => {
    const existingTxn: DedupCandidate = {
      id: "tx-confirmed-1",
      sources: ["app"],
      amount: 15000,
      direction: "out",
      last4: "1234",
      merchant: "Chai Point",
      merchantKey: "chai point",
      upi_ref: "UPI11223344",
      occurred_at: BASE_ISO,
      status: "confirmed",
    };

    const duplicateSms: ParsedTransaction = {
      source: "sms",
      amountPaise: 15000,
      direction: "out",
      last4: "1234",
      merchant: "Chai Point",
      merchantKey: "chai point",
      upiRef: "UPI11223344",
      occurredAt: TEN_MINS_LATER_ISO,
      rawText: "raw",
    };

    const result = findMatchingTransaction(duplicateSms, [existingTxn]);
    expect(result.isMatch).toBe(true);
    expect(result.targetId).toBe("tx-confirmed-1");
  });

  it("does NOT merge two same-source captures with different UPI refs (e.g. 2 separate chai debits)", () => {
    const firstChaiSms: DedupCandidate = {
      id: "pending-chai-1",
      sources: ["sms"],
      amount: 2000,
      direction: "out",
      last4: "1234",
      merchant: "Sharma Tea Stall",
      merchantKey: "sharma tea stall",
      upi_ref: "REF_CHAI_1",
      occurred_at: BASE_ISO,
      status: "pending",
    };

    const secondChaiSms: ParsedTransaction = {
      source: "sms", // SAME SOURCE
      amountPaise: 2000,
      direction: "out",
      last4: "1234",
      merchant: "Sharma Tea Stall",
      merchantKey: "sharma tea stall",
      upiRef: "REF_CHAI_2", // DIFFERENT REF
      occurredAt: THREE_MINS_LATER_ISO,
      rawText: "raw",
    };

    const result = findMatchingTransaction(secondChaiSms, [firstChaiSms]);
    expect(result.isMatch).toBe(false);
  });

  it("does NOT merge cross-source captures received beyond 5 minutes apart", () => {
    const existingAppTxn: DedupCandidate = {
      id: "pending-old",
      sources: ["app"],
      amount: 50000,
      direction: "out",
      last4: "1234",
      merchant: "Blue Tokai Coffee",
      merchantKey: "blue tokai coffee",
      upi_ref: null,
      occurred_at: BASE_ISO,
      status: "pending",
    };

    const incomingSmsLate: ParsedTransaction = {
      source: "sms",
      amountPaise: 50000,
      direction: "out",
      last4: "1234",
      merchant: "Blue Tokai Coffee",
      merchantKey: "blue tokai coffee",
      upiRef: "REF_LATE_123",
      occurredAt: TEN_MINS_LATER_ISO, // 10 minutes later (> 5 mins)
      rawText: "raw",
    };

    const result = findMatchingTransaction(incomingSmsLate, [existingAppTxn]);
    expect(result.isMatch).toBe(false);
  });
});

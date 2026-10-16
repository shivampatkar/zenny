/* eslint-disable @typescript-eslint/no-require-imports */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { insertRawCapture, getRawCaptures, updateRawCaptureStatus } from "./db";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

describe("Local Raw Captures DB", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("inserts and retrieves raw captures with order newest first", async () => {
    const cap1 = await insertRawCapture({
      source: "sms",
      sender: "AX-KOTAKB-S",
      body: "Sent Rs.234.00 ...",
      received_at: 1000,
    });

    const cap2 = await insertRawCapture({
      source: "app",
      sender: "com.msf.kbank.mobile",
      title: "Paid",
      body: "Debited",
      received_at: 2000,
    });

    const all = await getRawCaptures("all");
    expect(all.length).toBe(2);
    expect(all[0].id).toBe(cap2.id); // Newest first
    expect(all[1].id).toBe(cap1.id);
  });

  it("updates capture status and parsed JSON", async () => {
    const cap = await insertRawCapture({
      source: "sms",
      sender: "AX-KOTAKB-S",
      body: "Sent Rs.234.00",
      received_at: Date.now(),
      parse_status: "new",
    });

    await updateRawCaptureStatus(cap.id, {
      parse_status: "parsed",
      parsed_json: JSON.stringify({ amountPaise: 23400 }),
      transaction_id: "tx-123",
    });

    const parsedOnly = await getRawCaptures("parsed");
    expect(parsedOnly.length).toBe(1);
    expect(parsedOnly[0].parse_status).toBe("parsed");
    expect(parsedOnly[0].transaction_id).toBe("tx-123");
  });
});

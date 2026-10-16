import {
  parseKotakCapture,
  parseKotakSms,
  parseRupeesToPaise,
  areMerchantKeysCompatible,
  normalizeMerchantKey,
  isKotakCapture,
} from "./kotak";
import { fixtures } from "../__fixtures__/kotak";

describe("Kotak Pure Parser", () => {
  const FIXED_TIME = 1790000000000; // Sample epoch ms

  describe("Fixtures Verification", () => {
    it("parses sms upi debit fixture", () => {
      const f = fixtures[0];
      const parsed = parseKotakCapture({
        source: f.source,
        sender: f.sender,
        body: f.body,
        received_at: FIXED_TIME,
      });

      expect(parsed).not.toBeNull();
      expect(parsed?.amountPaise).toBe(f.expect.amountPaise);
      expect(parsed?.direction).toBe(f.expect.direction);
      expect(parsed?.last4).toBe(f.expect.last4);
      expect(parsed?.merchant).toBe(f.expect.merchant);
      expect(parsed?.upiRef).toBe(f.expect.upiRef);
      expect(parsed?.date).toBe(f.expect.date);
    });

    it("parses sms upi debit with truncated merchant fixture", () => {
      const f = fixtures[1];
      const parsed = parseKotakCapture({
        source: f.source,
        sender: f.sender,
        body: f.body,
        received_at: FIXED_TIME,
      });

      expect(parsed).not.toBeNull();
      expect(parsed?.amountPaise).toBe(f.expect.amountPaise);
      expect(parsed?.merchant).toBe(f.expect.merchant);
    });

    it("parses app upi debit notification fixture", () => {
      const f = fixtures[2];
      const parsed = parseKotakCapture({
        source: f.source,
        sender: f.sender,
        title: f.title,
        body: f.body,
        received_at: FIXED_TIME,
      });

      expect(parsed).not.toBeNull();
      expect(parsed?.amountPaise).toBe(f.expect.amountPaise);
      expect(parsed?.direction).toBe(f.expect.direction);
      expect(parsed?.last4).toBe(f.expect.last4);
      expect(parsed?.merchant).toBe(f.expect.merchant);
      expect(parsed?.upiRef).toBeNull();
    });
  });

  describe("Amount Sanitization (Integer Paise)", () => {
    it("converts standard decimal amount", () => {
      expect(parseRupeesToPaise("234.00")).toBe(23400);
      expect(parseRupeesToPaise("1,234.50")).toBe(123450);
    });

    it("converts whole rupee amount without decimal", () => {
      expect(parseRupeesToPaise("500")).toBe(50000);
      expect(parseRupeesToPaise("5")).toBe(500);
    });

    it("converts single-digit decimal amount", () => {
      expect(parseRupeesToPaise("5.5")).toBe(550);
    });

    it("converts large comma-separated Indian amounts", () => {
      expect(parseRupeesToPaise("1,23,456.00")).toBe(12345600);
    });
  });

  describe("Allow-list & Non-Kotak Filtering", () => {
    it("rejects non-Kotak SMS sender", () => {
      expect(isKotakCapture({ source: "sms", sender: "VM-HDFCBK" })).toBe(false);
      expect(isKotakCapture({ source: "sms", sender: "JM-SBIINB" })).toBe(false);

      const parsed = parseKotakCapture({
        source: "sms",
        sender: "VM-HDFCBK",
        body: "Sent Rs.234.00 from Kotak Bank A/c X1234 to Fuel Station on 21-09-26. UPI Ref 123456789012.",
        received_at: FIXED_TIME,
      });
      expect(parsed).toBeNull();
    });

    it("accepts valid Kotak SMS sender variations", () => {
      expect(isKotakCapture({ source: "sms", sender: "AX-KOTAKB-S" })).toBe(true);
      expect(isKotakCapture({ source: "sms", sender: "BZ-KOTAKB" })).toBe(true);
      expect(isKotakCapture({ source: "sms", sender: "VK-KOTAKB-T" })).toBe(true);
    });

    it("returns null on OTP or promotional message", () => {
      const otpMsg = "Your Kotak Bank OTP is 492019 for login. Valid for 5 mins. Do not share.";
      const parsed = parseKotakSms(otpMsg, FIXED_TIME);
      expect(parsed).toBeNull();
    });
  });

  describe("Merchant Normalization & Prefix Compatibility", () => {
    it("normalizes keys cleanly", () => {
      expect(normalizeMerchantKey("Test Fuel Station")).toBe("test fuel station");
      expect(normalizeMerchantKey("Swiggy, Bangalore-")).toBe("swiggy bangalore");
    });

    it("matches prefix-compatible merchants when shorter is >= 8 chars", () => {
      const full = normalizeMerchantKey("Test Fuel Station");
      const truncated = normalizeMerchantKey("Test Fuel Statio");
      expect(areMerchantKeysCompatible(truncated, full)).toBe(true);
      expect(areMerchantKeysCompatible(full, truncated)).toBe(true);
    });

    it("rejects non-prefix matches or short mismatches", () => {
      expect(areMerchantKeysCompatible("swiggy", "zomato")).toBe(false);
      expect(areMerchantKeysCompatible("tea", "tea stall")).toBe(false); // shorter < 8 chars
    });
  });
});

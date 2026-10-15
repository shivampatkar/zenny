import { toPaise, fromPaise, formatMoney, formatCompact } from "./money";

describe("money utilities", () => {
  describe("toPaise & fromPaise", () => {
    it("converts decimal rupees to integer paise correctly", () => {
      expect(toPaise(0)).toBe(0);
      expect(toPaise(10)).toBe(1000);
      expect(toPaise(234.5)).toBe(23450);
      expect(toPaise("1,234.56")).toBe(123456);
      expect(toPaise(" 50.00 ")).toBe(5000);
    });

    it("converts integer paise back to rupees", () => {
      expect(fromPaise(123456)).toBe(1234.56);
      expect(fromPaise(5000)).toBe(50);
      expect(fromPaise(0)).toBe(0);
    });
  });

  describe("formatMoney", () => {
    it("formats Indian numbers with commas", () => {
      expect(formatMoney(10000)).toBe("₹100");
      expect(formatMoney(100000)).toBe("₹1,000");
      expect(formatMoney(10000000)).toBe("₹1,00,000");
      expect(formatMoney(12345600)).toBe("₹1,23,456");
      expect(formatMoney(1234567800)).toBe("₹1,23,45,678");
    });

    it("includes decimals when non-zero or forced", () => {
      expect(formatMoney(23450)).toBe("₹234.50");
      expect(formatMoney(23405)).toBe("₹234.05");
      expect(formatMoney(23400, { forceDecimals: true })).toBe("₹234.00");
    });

    it("handles negative numbers and expense signs with true minus", () => {
      expect(formatMoney(-50000)).toBe("−₹500");
      expect(formatMoney(50000, { showSign: true, type: "income" })).toBe("+₹500");
      expect(formatMoney(50000, { type: "expense" })).toBe("−₹500");
    });
  });

  describe("formatCompact", () => {
    it("compacts thousands, lakhs, and crores", () => {
      expect(formatCompact(50000)).toBe("₹500");
      expect(formatCompact(1500000)).toBe("₹15K");
      expect(formatCompact(12500000)).toBe("₹1.3L"); // 1,25,000 -> 1.3L
      expect(formatCompact(1500000000)).toBe("₹1.5Cr");
    });
  });
});

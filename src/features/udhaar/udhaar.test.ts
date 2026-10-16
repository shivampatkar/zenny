import {
  computeFriendSummaries,
  computeUdhaarOverview,
  generateWhatsAppReminderUrl,
  buildUpiPaymentUrl,
  generateWhatsAppReminderMessage,
} from "./utils";
import { UdhaarEntry } from "./types";

describe("Udhaar Engine & Utilities", () => {
  const mockEntries: UdhaarEntry[] = [
    {
      id: "u1",
      user_id: "test-user",
      friend_name: "Rahul",
      friend_phone: "9876543210",
      direction: "gave",
      amount: 45000, // ₹450
      entry_date: "2026-10-10",
      note: "Lunch split",
      status: "open",
      created_at: "2026-10-10",
    },
    {
      id: "u2",
      user_id: "test-user",
      friend_name: "rahul", // test case-insensitive
      friend_phone: null,
      direction: "gave",
      amount: 15000, // ₹150
      entry_date: "2026-10-12",
      note: "Coffee",
      status: "open",
      created_at: "2026-10-12",
    },
    {
      id: "u3",
      user_id: "test-user",
      friend_name: "Amit",
      friend_phone: "9123456789",
      direction: "took",
      amount: 20000, // ₹200 (user owes Amit)
      entry_date: "2026-10-08",
      note: "Cab share",
      status: "open",
      created_at: "2026-10-08",
    },
    {
      id: "u4",
      user_id: "test-user",
      friend_name: "Pooja",
      friend_phone: null,
      direction: "gave",
      amount: 30000, // ₹300
      entry_date: "2026-10-01",
      note: "Concert",
      status: "settled", // settled, should not affect net
      created_at: "2026-10-01",
    },
  ];

  it("aggregates entries per friend case-insensitively and computes net balances", () => {
    const friends = computeFriendSummaries(mockEntries);

    // Should group Rahul and rahul into 1 summary
    expect(friends.length).toBe(3);

    const rahul = friends.find((f) => f.friend_name.toLowerCase() === "rahul");
    expect(rahul).toBeDefined();
    expect(rahul?.net_balance).toBe(60000); // ₹450 + ₹150 = ₹600
    expect(rahul?.friend_phone).toBe("9876543210");
    expect(rahul?.open_entries_count).toBe(2);

    const amit = friends.find((f) => f.friend_name.toLowerCase() === "amit");
    expect(amit).toBeDefined();
    expect(amit?.net_balance).toBe(-20000); // -₹200

    const pooja = friends.find((f) => f.friend_name.toLowerCase() === "pooja");
    expect(pooja?.net_balance).toBe(0); // settled
    expect(pooja?.open_entries_count).toBe(0);
  });

  it("calculates overall receivable, payable, and net position", () => {
    const overview = computeUdhaarOverview(mockEntries);

    // Rahul owes ₹600
    expect(overview.total_receivable).toBe(60000);
    // User owes Amit ₹200
    expect(overview.total_payable).toBe(20000);
    // Net = 600 - 200 = ₹400
    expect(overview.net_position).toBe(40000);
  });

  it("generates formatted WhatsApp reminder URLs with phone number and note", () => {
    const url = generateWhatsAppReminderUrl("Rahul", "9876543210", 60000, "Lunch split");

    expect(url).toContain("https://wa.me/919876543210");
    expect(url).toContain(encodeURIComponent("₹600"));
    expect(url).toContain(encodeURIComponent("Lunch split"));
  });

  it("builds NPCI-compliant UPI deep links with exact amount and note", () => {
    const upiUrl = buildUpiPaymentUrl({
      upiId: "shivam@kotak",
      payeeName: "Shivam Patkar",
      amountPaise: 50000, // ₹500
      note: "Dinner split",
    });

    expect(upiUrl).toBe(
      "upi://pay?pa=shivam%40kotak&pn=Shivam%20Patkar&am=500.00&cu=INR&tn=Dinner%20split"
    );
  });

  it("embeds clickable UPI payment link in WhatsApp reminder message", () => {
    const msg = generateWhatsAppReminderMessage("Rahul", 50000, "Dinner split", {
      upiId: "shivam@kotak",
      payeeName: "Shivam Patkar",
    });

    expect(msg).toContain("₹500");
    expect(msg).toContain("Dinner split");
    expect(msg).toContain("upi://pay?pa=shivam%40kotak");
    expect(msg).toContain("UPI ID: shivam@kotak");
  });
});

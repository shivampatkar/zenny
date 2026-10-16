export const fixtures = [
  {
    name: "sms upi debit",
    source: "sms" as const,
    sender: "AX-KOTAKB-S",
    body: "Sent Rs.234.00 from Kotak Bank A/c X1234 to Test Fuel Station on 21-09-26. UPI Ref 123456789012. Not done by you? Tap https://kotak.bank.in/KBANKT/Fraud",
    expect: {
      amountPaise: 23400,
      direction: "out",
      last4: "1234",
      merchant: "Test Fuel Station",
      upiRef: "123456789012",
      date: "2026-09-21",
    },
  },
  {
    name: "sms upi debit, truncated merchant",
    source: "sms" as const,
    sender: "AX-KOTAKB-S",
    body: "Sent Rs.234.00 from Kotak Bank A/c X1234 to Test Fuel Statio on 21-09-26. UPI Ref 123456789012. Not done by you? Tap https://kotak.bank.in/KBANKT/Fraud",
    expect: {
      amountPaise: 23400,
      merchant: "Test Fuel Statio",
    },
  },
  {
    name: "app upi debit",
    source: "app" as const,
    sender: "com.msf.kbank.mobile",
    title: "₹234.00 paid to Test Fuel Station",
    body: "Amount debited from XX1234. Check out details.",
    expect: {
      amountPaise: 23400,
      direction: "out",
      last4: "1234",
      merchant: "Test Fuel Station",
      upiRef: null,
    },
  },
];

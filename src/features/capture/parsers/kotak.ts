import { RawCapture, ParsedTransaction } from "../types";

// 1 amount, 2 last4, 3 merchant (may be truncated), 4 date dd-mm-yy, 5 upi ref
export const KOTAK_SMS_UPI_DEBIT =
  /^Sent Rs\.?\s?([\d,]+(?:\.\d{1,2})?) from Kotak Bank A\/c X?(\d{4}) to (.+?) on (\d{2}-\d{2}-\d{2})\. UPI Ref (\d{9,14})/i;

// line 1: 1 amount, 2 merchant (full name)
export const KOTAK_APP_PAID_TO = /^₹\s?([\d,]+(?:\.\d{1,2})?) paid to (.+)$/i;

// line 2: 1 last4
export const KOTAK_APP_DEBITED = /Amount debited from X{1,2}(\d{4})/i;

// Sender allow-list
export const KOTAK_SMS_SENDER_REGEX = /^[A-Z]{2}-KOTAKB(-[A-Z])?$/i;
export const KOTAK_APP_PACKAGES = ["com.msf.kbank.mobile", "com.kotak.bank"];

/**
 * Checks whether an incoming capture is from Kotak Bank.
 */
export function isKotakCapture(capture: { source: string; sender?: string }): boolean {
  if (capture.source === "sms") {
    if (!capture.sender) return false;
    return KOTAK_SMS_SENDER_REGEX.test(capture.sender.trim()) || capture.sender.toUpperCase().includes("KOTAKB");
  }
  if (capture.source === "app") {
    if (!capture.sender) return true; // Accept if sender is unspecified or matches
    const lowerSender = capture.sender.toLowerCase();
    return KOTAK_APP_PACKAGES.some((pkg) => lowerSender.includes(pkg)) || lowerSender.includes("kotak");
  }
  return false;
}

/**
 * Converts a rupee string (e.g. "1,234.50", "234", "5.5") into integer paise.
 * Uses string manipulation to avoid floating-point inaccuracies.
 */
export function parseRupeesToPaise(rupeeStr: string): number {
  const cleaned = rupeeStr.replace(/,/g, "").trim();
  const parts = cleaned.split(".");
  const whole = parseInt(parts[0], 10) || 0;
  let fraction = 0;
  if (parts.length > 1) {
    const fractionStr = (parts[1] + "00").slice(0, 2);
    fraction = parseInt(fractionStr, 10) || 0;
  }
  return whole * 100 + fraction;
}

/**
 * Normalizes merchant name for display (trims, collapses multiple spaces, strips trailing punctuation).
 */
export function normalizeMerchantDisplay(merchant: string): string {
  return merchant
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.,;:-]+$/, "")
    .trim();
}

/**
 * Normalizes merchant name for deduplication and rule lookup key.
 * (lowercase, collapse spaces, remove punctuation).
 */
export function normalizeMerchantKey(merchant: string): string {
  return merchant
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Two merchant keys are prefix-compatible if equal or if one is a prefix of the other
 * and the shorter has at least 8 characters.
 */
export function areMerchantKeysCompatible(keyA: string, keyB: string): boolean {
  if (!keyA || !keyB) return false;
  if (keyA === keyB) return true;
  const shorter = keyA.length <= keyB.length ? keyA : keyB;
  const longer = keyA.length > keyB.length ? keyA : keyB;
  if (shorter.length >= 8 && longer.startsWith(shorter)) {
    return true;
  }
  return false;
}

/**
 * Converts "dd-mm-yy" date from SMS to "20yy-mm-dd" in IST.
 */
export function parseSmsDate(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const day = parts[0].padStart(2, "0");
    const month = parts[1].padStart(2, "0");
    let year = parts[2];
    if (year.length === 2) {
      year = `20${year}`;
    }
    return `${year}-${month}-${day}`;
  }
  return new Date().toISOString().split("T")[0];
}

/**
 * Parses a Kotak SMS message body.
 */
export function parseKotakSms(body: string, receivedAt: number): ParsedTransaction | null {
  const cleanBody = body.trim();
  const match = cleanBody.match(KOTAK_SMS_UPI_DEBIT);
  if (!match) return null;

  const [, amountStr, last4, rawMerchant, rawDate, upiRef] = match;
  const amountPaise = parseRupeesToPaise(amountStr);
  const merchant = normalizeMerchantDisplay(rawMerchant);
  const merchantKey = normalizeMerchantKey(merchant);
  const date = parseSmsDate(rawDate);

  return {
    source: "sms",
    amountPaise,
    direction: "out",
    last4,
    merchant,
    merchantKey,
    upiRef,
    date,
    occurredAt: new Date(receivedAt).toISOString(),
    rawText: cleanBody,
  };
}

/**
 * Parses a Kotak811 app notification (title + text).
 */
export function parseKotakApp(
  title: string | undefined,
  body: string,
  receivedAt: number
): ParsedTransaction | null {
  const combined = `${title || ""}\n${body}`.trim();
  const lines = combined.split("\n").map((l) => l.trim()).filter(Boolean);

  let amountStr: string | null = null;
  let rawMerchant: string | null = null;
  let last4: string | null = null;

  for (const line of lines) {
    const paidMatch = line.match(KOTAK_APP_PAID_TO);
    if (paidMatch) {
      amountStr = paidMatch[1];
      rawMerchant = paidMatch[2];
      continue;
    }
    const debitMatch = line.match(KOTAK_APP_DEBITED);
    if (debitMatch) {
      last4 = debitMatch[1];
      continue;
    }
  }

  if (!amountStr || !rawMerchant) {
    return null;
  }

  const amountPaise = parseRupeesToPaise(amountStr);
  const merchant = normalizeMerchantDisplay(rawMerchant);
  const merchantKey = normalizeMerchantKey(merchant);

  return {
    source: "app",
    amountPaise,
    direction: "out",
    last4: last4 || null,
    merchant,
    merchantKey,
    upiRef: null,
    date: new Date(receivedAt).toISOString().split("T")[0],
    occurredAt: new Date(receivedAt).toISOString(),
    rawText: combined,
  };
}

/**
 * Master Kotak parser entrypoint.
 * Returns parsed transaction if valid, or null if unparsed.
 */
export function parseKotakCapture(capture: Pick<RawCapture, "source" | "sender" | "title" | "body" | "received_at">): ParsedTransaction | null {
  if (!isKotakCapture(capture)) {
    return null;
  }

  if (capture.source === "sms") {
    return parseKotakSms(capture.body, capture.received_at);
  }

  if (capture.source === "app") {
    return parseKotakApp(capture.title || undefined, capture.body, capture.received_at);
  }

  return null;
}

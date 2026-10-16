import { ParsedTransaction } from "./types";
import { areMerchantKeysCompatible } from "./parsers/kotak";

export interface DedupCandidate {
  id: string;
  sources: string[];
  amount: number; // in paise
  direction?: "in" | "out" | null;
  last4?: string | null;
  merchant?: string | null;
  merchantKey?: string | null;
  upi_ref?: string | null;
  occurred_at: string;
  status: "pending" | "confirmed";
}

export interface MergeResult {
  isMatch: boolean;
  targetId?: string;
  mergedData?: {
    merchant: string;
    upi_ref: string | null;
    occurred_at: string;
    sources: string[];
  };
}

const FIVE_MINUTES_MS = 5 * 60 * 1000;

/**
 * Checks whether an incoming parsed transaction matches an existing candidate transaction.
 * Follows the 4 golden rules from PARSER_SPEC.md.
 */
export function findMatchingTransaction(
  incoming: ParsedTransaction,
  existingList: DedupCandidate[]
): MergeResult {
  for (const existing of existingList) {
    // Rule 1: Same UPI Ref -> always merge
    if (incoming.upiRef && existing.upi_ref && incoming.upiRef === existing.upi_ref) {
      return buildMergeResult(incoming, existing);
    }

    // If both have different non-null UPI refs, they cannot be the same transaction
    if (incoming.upiRef && existing.upi_ref && incoming.upiRef !== existing.upi_ref) {
      continue;
    }

    // Rule 3: Never merge two captures from the same source unless identical UPI Ref
    if (existing.sources.includes(incoming.source)) {
      continue;
    }

    // Rule 2: Cross-source match
    // Only pending transactions can be merged by cross-source heuristics
    if (existing.status !== "pending") {
      continue;
    }

    // Must have same amount
    if (existing.amount !== incoming.amountPaise) {
      continue;
    }

    // Must have same direction
    if (existing.direction && incoming.direction && existing.direction !== incoming.direction) {
      continue;
    }

    // Same account last4 (or both unknown)
    if (existing.last4 && incoming.last4 && existing.last4 !== incoming.last4) {
      continue;
    }

    // Within ±5 minutes
    const incomingTime = new Date(incoming.occurredAt).getTime();
    const existingTime = new Date(existing.occurred_at).getTime();
    if (Math.abs(incomingTime - existingTime) > FIVE_MINUTES_MS) {
      continue;
    }

    // Merchant keys equal or prefix-compatible
    if (incoming.merchantKey && existing.merchantKey) {
      if (!areMerchantKeysCompatible(incoming.merchantKey, existing.merchantKey)) {
        continue;
      }
    }

    // All Rule 2 checks passed!
    return buildMergeResult(incoming, existing);
  }

  return { isMatch: false };
}

function buildMergeResult(incoming: ParsedTransaction, existing: DedupCandidate): MergeResult {
  // UPI Ref: preference to non-null (typically SMS)
  const upi_ref = incoming.upiRef || existing.upi_ref || null;

  // Merchant display: pick the longer name
  const incomingMerchant = incoming.merchant || "";
  const existingMerchant = existing.merchant || "";
  const merchant = incomingMerchant.length >= existingMerchant.length ? incomingMerchant : existingMerchant;

  // Earliest occurred_at
  const incomingTime = new Date(incoming.occurredAt).getTime();
  const existingTime = new Date(existing.occurred_at).getTime();
  const occurred_at = incomingTime <= existingTime ? incoming.occurredAt : existing.occurred_at;

  // Sources union
  const sourcesSet = new Set([...existing.sources, incoming.source]);
  const sources = Array.from(sourcesSet);

  return {
    isMatch: true,
    targetId: existing.id,
    mergedData: {
      merchant,
      upi_ref,
      occurred_at,
      sources,
    },
  };
}

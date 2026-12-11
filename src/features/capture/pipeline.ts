import { currentScope } from "@/features/ledgers/store";
import { NotificationCapture } from "modules/notification-capture";
import { insertRawCapture, updateRawCaptureStatus } from "./db";
import { parseKotakCapture, isKotakCapture, normalizeMerchantKey } from "./parsers/kotak";
import { findMatchingTransaction, DedupCandidate } from "./dedup";
import { getSuggestedCategory } from "./merchantRules";
import {
  fetchTransactions,
  createPendingTransaction,
  updatePendingTransaction,
} from "@/features/transactions/api";
import { fetchAccounts } from "@/features/accounts/api";

export interface PipelineResult {
  drainedCount: number;
  newPendingCount: number;
  mergedCount: number;
  ignoredCount: number;
  unparsedCount: number;
}

/**
 * Drains native SMS & notification queue, persists raw captures locally,
 * runs the Kotak parser, deduplicates cross-source items, and populates Pending Inbox.
 */
export async function drainAndProcessCaptures(): Promise<PipelineResult> {
  const scope = currentScope();
  const drained = NotificationCapture.drainQueue();
  const result: PipelineResult = {
    drainedCount: drained.length,
    newPendingCount: 0,
    mergedCount: 0,
    ignoredCount: 0,
    unparsedCount: 0,
  };

  if (drained.length === 0) {
    return result;
  }

  const accounts = await fetchAccounts(scope);
  const bankAccounts = accounts.filter((a) => a.type === "bank" && !a.is_archived);
  const defaultBank = bankAccounts[0] || accounts[0];

  let currentTransactions = await fetchTransactions(scope);

  for (const item of drained) {
    // 1. Insert into local SQLite table raw_captures
    const rawRecord = await insertRawCapture({
      source: item.source,
      sender: item.sender,
      title: item.title,
      body: item.body,
      received_at: item.receivedAt,
      parse_status: "new",
    });

    // 2. Allow-list check
    if (!isKotakCapture({ source: item.source, sender: item.sender })) {
      await updateRawCaptureStatus(rawRecord.id, { parse_status: "ignored" });
      result.ignoredCount++;
      continue;
    }

    // 3. Parse with pure Kotak parser
    const parsed = parseKotakCapture({
      source: item.source,
      sender: item.sender,
      title: item.title,
      body: item.body,
      received_at: item.receivedAt,
    });

    if (!parsed) {
      await updateRawCaptureStatus(rawRecord.id, {
        parse_status: "unparsed",
        error: "Message structure did not match Kotak UPI debit format",
      });
      result.unparsedCount++;
      continue;
    }

    // 4. Build candidate list for deduplication
    const dedupCandidates: DedupCandidate[] = currentTransactions.map((tx) => ({
      id: tx.id,
      sources: tx.sources || ["manual"],
      amount: tx.amount,
      direction: tx.direction,
      last4: accounts.find((a) => a.id === tx.account_id)?.last4 || null,
      merchant: tx.merchant,
      merchantKey: tx.merchant ? normalizeMerchantKey(tx.merchant) : null,
      upi_ref: tx.upi_ref,
      occurred_at: tx.occurred_at,
      status: tx.status,
    }));

    // 5. Run deduplication engine
    const match = findMatchingTransaction(parsed, dedupCandidates);

    if (match.isMatch && match.targetId && match.mergedData) {
      // Cross-source merge with existing pending/confirmed transaction
      await updatePendingTransaction(match.targetId, match.mergedData, scope);
      await updateRawCaptureStatus(rawRecord.id, {
        parse_status: "parsed",
        transaction_id: match.targetId,
        parsed_json: JSON.stringify(parsed),
      });

      // Update in-memory list for subsequent captures in same drain
      currentTransactions = currentTransactions.map((t) =>
        t.id === match.targetId
          ? {
              ...t,
              ...match.mergedData,
            }
          : t
      );
      result.mergedCount++;
    } else {
      // 6. Brand new pending transaction
      // Match account by last4
      if (!defaultBank) {
        await updateRawCaptureStatus(rawRecord.id, { parse_status: "unparsed", error: "No account in this book" });
        result.unparsedCount++;
        continue;
      }
      let targetAccountId = defaultBank.id;
      if (parsed.last4) {
        const matchedAcc = bankAccounts.find((a) => a.last4 === parsed.last4);
        if (matchedAcc) {
          targetAccountId = matchedAcc.id;
        }
      }

      // Check merchant category auto-suggestion
      let suggestedCategoryId: string | null = null;
      if (parsed.merchantKey) {
        const suggestion = await getSuggestedCategory(parsed.merchantKey);
        if (suggestion && (!scope.userId || /^[0-9a-f-]{36}$/i.test(suggestion.categoryId))) {
          suggestedCategoryId = suggestion.categoryId;
        }
      }

      const newPendingTx = await createPendingTransaction({
        account_id: targetAccountId,
        amount: parsed.amountPaise,
        merchant: parsed.merchant,
        category_id: suggestedCategoryId,
        sources: [parsed.source],
        upi_ref: parsed.upiRef,
        occurred_at: parsed.occurredAt,
      }, scope);

      await updateRawCaptureStatus(rawRecord.id, {
        parse_status: "parsed",
        transaction_id: newPendingTx.id,
        parsed_json: JSON.stringify(parsed),
      });

      currentTransactions = [newPendingTx, ...currentTransactions];
      result.newPendingCount++;
    }
  }

  return result;
}

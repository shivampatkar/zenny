import { formatMoney } from "@/lib/money";
import { FriendSummary, UdhaarEntry, UdhaarOverview } from "./types";

/**
 * Groups raw Udhaar entries by friend and calculates net balances.
 */
export function computeFriendSummaries(entries: UdhaarEntry[]): FriendSummary[] {
  const friendMap = new Map<
    string,
    {
      displayName: string;
      phone: string | null;
      entries: UdhaarEntry[];
    }
  >();

  for (const entry of entries) {
    const key = entry.friend_name.trim().toLowerCase();
    const existing = friendMap.get(key);
    if (!existing) {
      friendMap.set(key, {
        displayName: entry.friend_name.trim(),
        phone: entry.friend_phone || null,
        entries: [entry],
      });
    } else {
      existing.entries.push(entry);
      if (!existing.phone && entry.friend_phone) {
        existing.phone = entry.friend_phone;
      }
    }
  }

  const summaries: FriendSummary[] = [];

  for (const [, data] of friendMap) {
    let netBalance = 0;
    let totalLent = 0;
    let totalBorrowed = 0;
    let openCount = 0;

    for (const entry of data.entries) {
      if (entry.status === "open") {
        openCount++;
        if (entry.direction === "gave") {
          netBalance += entry.amount;
          totalLent += entry.amount;
        } else {
          netBalance -= entry.amount;
          totalBorrowed += entry.amount;
        }
      }
    }

    summaries.push({
      friend_name: data.displayName,
      friend_phone: data.phone,
      net_balance: netBalance,
      total_lent: totalLent,
      total_borrowed: totalBorrowed,
      open_entries_count: openCount,
      entries: data.entries.sort(
        (a, b) => new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime()
      ),
    });
  }

  // Sort by absolute balance descending (biggest debts/loans first)
  return summaries.sort((a, b) => Math.abs(b.net_balance) - Math.abs(a.net_balance));
}

/**
 * Computes high-level Udhaar overview metrics.
 */
export function computeUdhaarOverview(entries: UdhaarEntry[]): UdhaarOverview {
  const friends = computeFriendSummaries(entries);

  let totalReceivable = 0;
  let totalPayable = 0;

  for (const friend of friends) {
    if (friend.net_balance > 0) {
      totalReceivable += friend.net_balance;
    } else if (friend.net_balance < 0) {
      totalPayable += Math.abs(friend.net_balance);
    }
  }

  return {
    total_receivable: totalReceivable,
    total_payable: totalPayable,
    net_position: totalReceivable - totalPayable,
    friends,
  };
}

/**
 * Formats a friendly WhatsApp reminder message and deep link URL.
 */
export function generateWhatsAppReminderUrl(
  friendName: string,
  phone: string | null,
  netBalancePaise: number,
  note?: string | null
): string {
  const amountStr = formatMoney(Math.abs(netBalancePaise));
  const noteSnippet = note ? ` (${note})` : "";
  const message = `Hey ${friendName}! Just a gentle reminder regarding ${amountStr}${noteSnippet} on Zenny. Whenever you get a moment! 👍`;

  const encodedMessage = encodeURIComponent(message);

  if (phone) {
    // Strip non-digit characters
    let cleanPhone = phone.replace(/\D/g, "");
    // If Indian 10-digit without country code, prepend 91
    if (cleanPhone.length === 10) {
      cleanPhone = `91${cleanPhone}`;
    }
    return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
  }

  return `https://wa.me/?text=${encodedMessage}`;
}

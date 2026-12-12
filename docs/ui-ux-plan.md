# Zenny UI and UX implementation brief

**Goal:** A person opening Zenny should immediately know which book they are in, how much they can spend today, and where to record an expense. A person reviewing a budget should be able to tap the amount and see the purchases that explain it.

Start from commit `65def17` or a later revision containing it. Read `AGENTS.md` first. The app already has light and dark themes, a practice walkthrough, book switching, transaction entry, transfer account selection, and save feedback. Build on those flows. Deliver the following three milestones in order so each can be reviewed on its own.

## 1. Make Home easier to scan

**Start in** `src/app/(tabs)/index.tsx`, `src/features/home/components/BudgetWalkthrough.tsx`, and `src/app/settings.tsx`.

| Position | What the user sees | What happens on tap |
| --- | --- | --- |
| Header | Active book name with a chevron. Settings stays on the right. | Book name opens the existing switcher. |
| Main card | **Safe to spend today** with the daily amount in the largest type. Below it, show **Spendable balance** and the amount after reserves. | Open the existing spendable breakdown. Keep the balance visibility control. |
| Quick actions | **Expense**, **Income**, **Transfer**, **Add account**. Give Expense the strongest visual emphasis. | Open the corresponding existing form with the correct type selected. |
| Below the actions | Pending Inbox items when present, monthly budgets once available, cash flow, accounts, then recent activity. | Each summary opens its relevant details. |

- Use the existing `safe_today` and `spendable` values. These amounts answer different questions. If the spendable balance is negative, show the actual deficit and the calculated daily allowance. While loading, show a placeholder. On failure, show **Balance unavailable** and **Retry**.
- On a first visit, place a compact **Try a practice budget** invitation below the quick actions. Open the existing interactive steps on tap. Keep Back, Skip, Finish, and the saved completion preference. Put **Replay budget walkthrough** in Settings so returning users can find it without a permanent Home card.
- Keep the active book name visible during expense entry. Preserve the entered amount on a save failure and show the existing device or cloud confirmation on success.

**Acceptance:** On a 360 × 800 phone viewport at default text size, a returning user can identify the book, read today’s amount, and tap Expense without scrolling. Switching books updates both amounts. Hiding balances masks both figures, including their screen-reader labels.

## 2. Give transactions a searchable history

**Start in** `src/features/transactions/components/RecentTransactionsSection.tsx`, `TransactionItem.tsx` in the same folder, and `src/app/transaction/[id].tsx`. Add an Expo Router screen such as `src/app/transactions.tsx`.

- On Home, show the five most recent entries for the active book, newest first. Preserve day grouping. Add **View all** beside **Recent activity** and reuse the existing row and detail screen.
- In history, show the book name, merchant search, month filter, and category filter. Default to all dates and categories when opened from Home. Apply the filters together. Search case-insensitively and provide **Clear filters** when a search returns zero matches.
- Show merchant or category, date, and formatted amount on every row. Identify income, expenses, transfers, and pending items with signs, icons, or text. Use a virtualized list for long histories and ensure search covers the full book, including older cloud pages.
- A genuinely empty book offers **Add your first expense**. A fetch failure offers **Retry**. Returning from a detail screen restores the filters and scroll position.

**Acceptance:** With seven entries, Home shows five and history can reach all seven. Find a merchant from last month, open the entry, then go back. The same filtered results should still be visible. Repeat with two books containing a merchant of the same name and verify each shows only its own entries.

## 3. Add monthly category budgets

**Start in** `src/features/categories/hooks.ts`, `src/features/transactions/types.ts`, and `src/features/ledgers/`. This milestone adds persisted data as well as UI. Reuse the active book’s actual category IDs, existing money formatter, and transaction history from milestone 2.

1. In **Monthly budgets**, offer **Set a budget**. Ask for an expense category, month, and positive rupee limit. Allow editing an existing limit. Save one limit per user, book, category, and calendar month. Persist device books locally and signed-in books in Supabase with user-scoped access. If cloud storage needs a migration, include it and document the deployment step.
2. Show the amount left first. Example for a ₹5,000 limit and ₹3,200 spent: **Food · ₹1,800 left**, then **₹3,200 spent of ₹5,000**, with a progress bar. Opening the card shows the confirmed expenses behind that exact total, filtered to the same book, month, and category.
3. Count confirmed expenses by their occurrence date in the local calendar month. Keep arithmetic in integer paise. Transfers, pending captures, adjustments, and income do not count. For this version, a refund recorded as income stays outside the category calculation because the current transaction model has no link to the original purchase. Setting a limit does not move money into reserves.
4. Use these proposed thresholds consistently. Below 80% spent, show the normal progress bar. From 80% to below 100%, add amber and the remaining amount. At exactly 100%, say **₹0 left**. Above 100%, show **₹250 over budget** for a ₹250 excess. Cap the bar at full width while displaying the exact amount.

**Acceptance:** A confirmed ₹250 expense changes ₹1,800 left to ₹1,550 left. A pending ₹250 entry leaves the balance at ₹1,800 until approval. Check month boundaries, editing a limit, deleting an expense, switching books, and reopening the app. An older book with no limits should show the setup action.

## Colour and typography

Use the existing semantic tokens in `src/theme/tokens.ts` and the existing Plus Jakarta Sans weights. Apply the theme through shared components so Home, history, entry forms, and budget cards stay consistent.

| Use | Light theme | Dark theme |
| --- | --- | --- |
| Page / card | `#F5F5F7` / `#FFFFFF` | `#0A0A0C` / `#121216` |
| Main text / secondary text | `#0E0E11` / `#62626C` | `#F4F4F5` / `#8B8B96` |
| Primary action / text on action | Emerald `#087F58` / white `#FFFFFF` | Mint `#34D399` / dark ink `#04130E` |
| Approaching a limit | Amber `#B45309` | Amber `#F5A524` |
| Over budget or failed save | Red `#DC2626` | Coral `#F87171` |
| Transfer or informational detail | Blue `#2563EB` | Blue `#60A5FA` |

Keep the existing dark emerald gradient on the main balance card in both themes. Use neutral text for everyday spending so an ordinary expense does not look like an error. Use bold tabular numerals for balances, medium-weight labels, and the existing Indian currency grouping, including values such as **₹1,24,500.50**.

## Review before handoff

- Test the three user journeys above in light and dark mode. Check small screens, large system text, long book names, the software keyboard, and amounts above ₹1 lakh. Allow labels to wrap before clipping important amounts.
- Give icon buttons accessible names and generous touch targets. Announce selected filters and save failures. Pair every colour-coded state with meaningful text. Respect reduced-motion preferences.
- Follow the repository’s Expo SDK documentation instructions before editing native-facing code. Run `npx expo lint`, `npx tsc --noEmit`, and `npm test -- --runInBand`. Add regression coverage for budget arithmetic, book isolation, and filters.
- Hand back screenshots of Home, filtered history, and an over-budget card. State which platforms and cloud flows were exercised and which still need device or live-backend verification.

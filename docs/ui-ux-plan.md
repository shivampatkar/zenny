# Zenny UI and UX redesign — final implementation brief

**Goal:** A person opening Zenny should immediately know which book they are in, how much they can spend today, and where to record an expense. A person reviewing a budget should be able to tap the amount and see the purchases that explain it.

Read `AGENTS.md` and start from the current checkout. Home, walkthrough replay, searchable history (`src/app/transactions.tsx`), and monthly budgets (`src/features/budgets/`) already have implementations. Reuse them and their tests. Implement the redesign in this order:

1. Apply the shared palette, icons, status bars, and insets. Refresh Home and Add Expense.
2. Build the category and weekly interactions on Insights. Connect them to the existing history and budget flows.
3. Implement the three animations specified below. Carry the shared styling through Inbox, Udhaar, reserves, settings, and sign-in.
4. Run the acceptance checks and return the review materials listed at the end.

## 1. Make Home easier to scan

**Start in** `src/app/(tabs)/index.tsx`, `src/features/home/components/BudgetWalkthrough.tsx`, and `src/app/settings.tsx`.

| Position | What the user sees | What happens on tap |
| --- | --- | --- |
| Header | Active book name with a chevron. Settings stays on the right. | Book name opens the existing switcher. |
| Main card | Flat lavender surface. Remove the percentage bar, its percentage caption, and the gradient. Lead with **Safe to spend today** and the daily amount. Below it, show the spendable balance after reserves and the remaining days. | **View breakdown** opens the existing calculation. Keep the balance visibility control. |
| Quick actions | One filled **Expense** button followed by **Income** and **Transfer**. Put **Add account** in the Accounts section and its empty state. | Open the corresponding existing form with the correct type selected. |
| Below the actions | Pending Inbox items when present, monthly budgets once available, cash flow, accounts, then recent activity. | Each summary opens its relevant details. |

- Use the existing `safe_today` and `spendable` values. These amounts answer different questions. If the spendable balance is negative, show the actual deficit and the calculated daily allowance. While loading, show a placeholder. On failure, show **Balance unavailable** and **Retry**.
- On a first visit, place a compact **Try a practice budget** invitation below the quick actions. Open the existing interactive steps on tap. Keep Back, Skip, Finish, and the saved completion preference. Put **Replay budget walkthrough** in Settings so returning users can find it without a permanent Home card.
- Keep the active book name visible during expense entry. Preserve the entered amount on a save failure and show the existing device or cloud confirmation on success.

**Acceptance:** On a 360 × 800 phone viewport at default text size, a returning user can identify the book, read today’s amount, and tap Expense without scrolling. Switching books updates both amounts. Hiding balances masks both figures, including their screen-reader labels.

## 2. Give transactions a searchable history

**Start in** `src/app/transactions.tsx`, `src/features/transactions/components/RecentTransactionsSection.tsx`, `TransactionItem.tsx` in the same folder, and `src/app/transaction/[id].tsx`.

- On Home, show the five most recent entries for the active book, newest first. Preserve day grouping. Add **View all** beside **Recent activity** and reuse the existing row and detail screen.
- In history, show the book name, merchant search, month filter, and category filter. Default to all dates and categories when opened from Home. Apply the filters together. Search case-insensitively and provide **Clear filters** when a search returns zero matches.
- Show merchant or category, date, and formatted amount on every row. Identify income, expenses, transfers, and pending items with signs, icons, or text. Use a virtualized list for long histories and ensure search covers the full book, including older cloud pages.
- A genuinely empty book offers **Add your first expense**. A fetch failure offers **Retry**. Returning from a detail screen restores the filters and scroll position.

**Acceptance:** With seven entries, Home shows five and history can reach all seven. Find a merchant from last month, open the entry, then go back. The same filtered results should still be visible. Repeat with two books containing a merchant of the same name and verify each shows only its own entries.

## 3. Refine monthly category budgets

**Start in** `src/features/budgets/components/MonthlyBudgetsSection.tsx` and `src/features/budgets/calculations.ts`. Reuse the existing budget storage, the active book’s actual category IDs, money formatter, and transaction history. Verify the following behaviours while updating the presentation.

1. In **Monthly budgets**, offer **Set a budget**. Ask for an expense category, month, and positive rupee limit. Allow editing an existing limit. Save one limit per user, book, category, and calendar month. Persist device books locally and signed-in books in Supabase with user-scoped access. If cloud storage needs a migration, include it and document the deployment step.
2. Show the amount left first. Example for a ₹5,000 limit and ₹3,200 spent: **Food · ₹1,800 left**, then **₹3,200 spent of ₹5,000**, with a progress bar. Opening the card shows the confirmed expenses behind that exact total, filtered to the same book, month, and category.
3. Count confirmed expenses by their occurrence date in the local calendar month. Keep arithmetic in integer paise. Transfers, pending captures, adjustments, and income do not count. For this version, a refund recorded as income stays outside the category calculation because the current transaction model has no link to the original purchase. Setting a limit does not move money into reserves.
4. Use these proposed thresholds consistently. Below 80% spent, show the normal progress bar. From 80% to below 100%, add amber and the remaining amount. At exactly 100%, say **₹0 left**. Above 100%, show **₹250 over budget** for a ₹250 excess. Cap the bar at full width while displaying the exact amount.

**Acceptance:** A confirmed ₹250 expense changes ₹1,800 left to ₹1,550 left. A pending ₹250 entry leaves the balance at ₹1,800 until approval. Check month boundaries, editing a limit, deleting an expense, switching books, and reopening the app. An older book with no limits should show the setup action.

## 4. Make Insights answer “Where did my money go?”

**Start in** `src/app/(tabs)/insights.tsx` and `src/features/insights/analytics.ts`. Use confirmed expenses from the active book. Compute in integer paise and group by the local date the purchase occurred.

| Position | Interaction | Acceptance check |
| --- | --- | --- |
| First — Spending by category | Default to this month. Rank categories by spend. Each full-width row shows the category name, exact amount, percentage of that month’s spending, and a horizontal bar. Tap the row to open history filtered to that book, month, category, and confirmed expenses. Include uncategorised expenses in the total. | Tapping **Food · ₹3,200** opens purchases that add up to ₹3,200. Going back restores the month. An empty month offers a clear empty state. |
| Second — Weekly activity | Use **React Native Gifted Charts** for a seven-day bar chart. Default to this week, Monday through Sunday. Display the date range and let the user move between weeks. Tap a day to select its bar and update the day heading, exact total, and transaction list together. | A day with ₹250 and ₹400 expenses shows **₹650 spent** and both entries. A zero-spend day stays selectable via its day label and shows ₹0 with an empty list. Data-loading failures show Retry. |

Use ordinary accessible rows for the category list. For the weekly chart, give each day a labelled button or equivalent accessible control, including zero-height bars. Use a visible selection marker as well as colour. Test the chosen library and its required peers with SDK 57 on Android, iOS, and web; follow the repository’s Expo install instructions. [React Native Gifted Charts](https://github.com/Abhinandan-Kushwaha/react-native-gifted-charts)

## Colour and typography

Use the existing semantic tokens in `src/theme/tokens.ts` and the existing Plus Jakarta Sans weights. Apply the theme through shared components so Home, history, entry forms, and budget cards stay consistent.

| Use | Light theme | Dark theme |
| --- | --- | --- |
| Page / card | Warm ivory `#F7F4EF` / `#FFFFFF` | Ink `#17161D` / `#211F28` |
| Main balance card | Lavender `#ECE9FA` | Plum `#2A2638` |
| Main text / secondary text | Charcoal `#24212B` / `#625D69` | Warm white `#F5F1EA` / `#BDB6C6` |
| Primary action / text on action | Indigo `#514191` / white `#FFFFFF` | Lilac `#C5B8FF` / ink `#17161D` |
| Positive financial status | Green `#15803D` | Green `#4ADE80` |
| Approaching a limit | Amber `#B45309` | Amber `#F5A524` |
| Over budget or failed save | Red `#DC2626` | Coral `#F87171` |
| Transfer or informational detail | Blue `#2563EB` | Blue `#60A5FA` |

Apply the green pair to the existing `positive` token. Use it for income, savings contributions, and completed savings goals. Pair the colour with a sign or label, such as **+₹25,000 · Income**. For a successfully saved expense, animate the checkmark in the primary colour and keep **−₹500** neutral. Check legibility on the actual card surfaces in both themes.

Use neutral text for everyday spending and reserve red for errors or overspending. Use bold tabular numerals for balances, medium-weight labels, and the existing Indian currency grouping, including values such as **₹1,24,500.50**.

## Screen guide for the visual refresh

| Screen | Change | Review check |
| --- | --- | --- |
| Navigation | Keep tab positions stable. Pair each icon with a short label. Use an indigo or lilac tint and a subtle pill to identify the selected tab. | A first-time user can distinguish Inbox, Insights, and Udhaar without interpreting an unfamiliar symbol. |
| Add Expense / Income / Transfer | Lead with the amount, then account and category. For a transfer, show **From** and **To** together. Give the Save button clear saving, success, and retry states. | A failed save preserves every field. Success feedback appears after persistence succeeds. |
| Inbox | Put merchant and amount first. Show the proposed category beneath them. Pair swipe gestures with visible, accessible Approve and Dismiss actions. | Users can review an item one-handed or with a screen reader, and a failed approval leaves it available to retry. |
| Insights and budgets | Put the date range next to the total. Label each chart with amounts and category names. Keep progress bars for budgets with an explicit limit. | Someone can explain a category total and open the purchases behind it without relying on chart colours. |
| Udhaar | Group by person and use **You owe** or **Owes you** beside the amount. Keep settling a debt visually distinct from viewing its history. | Two equal amounts in opposite directions are distinguishable with colour disabled. |
| Accounts, reserves and spendable breakdown | Align amounts in a right-hand column. Show included balances, reserve holds, and the resulting spendable amount in calculation order. | The figures on the breakdown reconcile with Home. |
| Settings, sign-in and walkthrough | Group preferences by task. Keep Replay near Help. Give the opening practice step one illustration and one action. | A returning user can replay or skip the practice flow without affecting saved money. |

## Icons, illustrations and motion

- **Icons.** Use the existing Lucide family. Start with a consistent 20–24-unit outline and matching stroke weight. Use the same glyph for the same action on every screen. Pair arrows with **Income**, **Expense**, or **Transfer**. Give icon-only actions an accessible name and a touch area of at least 44 × 44 logical units.
- **Expense saved — draw the checkmark.** In the shared toast, use Reanimated and the existing SVG support to draw the two strokes of a checkmark once, in roughly 200 ms. Start after persistence succeeds and keep the result visible when the entry screen closes. Display **Saved on device** or **Synced** as appropriate. A rejected save keeps the form values and shows an error and retry action. Preserve Undo.
- **Inbox approved — slide the row out.** Use the existing Gesture Handler and Reanimated setup. The approval button and swipe must trigger the same behaviour. While saving, block duplicate approvals. After confirmation, slide the item out and collapse its space smoothly in roughly 200 ms. Coordinate with query refresh so the row gets its exit animation. On failure, return it to rest with **Retry**. Approving the last item reveals the empty state.
- **Practice reserve — move the coins.** When the user taps **Reserve ₹2,000**, play a bundled one-shot illustration of three coins moving into a rent envelope. Show the practice spendable amount changing from ₹5,000 to ₹3,000. Hold the final frame. Back followed by Reserve replays it once; incidental rerenders do not restart it. The practice flow must never write to a real book.
- **Reduced motion and performance.** Show the final frame immediately with Reduce Motion enabled. Decorative assets should be ignored by screen readers. Pause animated assets when their screen loses focus and check scrolling on a mid-range Android device with a long transaction list.
- **First review.** Present Home, Add Expense, and Inbox in both themes, plus a short recording of one successful save and one failed save. Review these before styling the remaining screens so any palette or motion changes are inexpensive.

## Expo SDK 57 and native screen behaviour

Implement this alongside the shared theme, before rolling the redesign across the tabs. Zenny already includes Expo StatusBar, SystemUI, SplashScreen, Image, Haptics, Expo Router, Reanimated, and Safe Area Context. Give each library a specific job.

| Concern | Implementation in Zenny |
| --- | --- |
| Status bar | In `src/app/_layout.tsx`, derive icon brightness from the actual surface behind the clock and battery. Use dark icons on ivory and light icons on ink. Keep the root StatusBar and native stack’s `statusBarStyle` in sync with the in-app theme, including when it differs from the phone theme. Today the book-loading and retry branches render before the root StatusBar. Cover those branches too. Check full-screen modal presentation and dismissal for stale icon colours. [Expo StatusBar](https://docs.expo.dev/versions/v57.0.0/sdk/status-bar/) |
| Edge-to-edge layout | Draw the page surface behind the system bars. Assign the top inset once to the shared header or screen, and the bottom inset once to the tab bar or sheet footer. Audit `Screen.tsx`, `AppHeader.tsx`, and `AppTabBar.tsx` together. Lists need enough bottom clearance for the floating tab bar so their last row is tappable. [Safe Area Context](https://docs.expo.dev/versions/v57.0.0/sdk/safe-area-context/) |
| Android bottom navigation | Review gesture navigation and three-button navigation separately. Use the themed root surface and bottom inset for both. Consider adding `expo-navigation-bar` only if the three-button controls need an explicit appearance override on supported devices. [Expo NavigationBar](https://docs.expo.dev/versions/v57.0.0/sdk/navigation-bar/) |
| Launch and theme changes | Update the light and dark splash backgrounds in `app.json` to ivory and ink. Match the first app-owned frame to the resolved theme. As soon as the splash disappears, show either usable content or a visible loading or retry state. Verify cold launch in a release build. [Expo SplashScreen](https://docs.expo.dev/versions/v57.0.0/sdk/splash-screen/) |
| Keyboard and sheets | Test sign-in, merchant search, Add Expense notes, and the monthly limit editor with the keyboard open. Keep the active field, validation message, and primary action reachable by scrolling. On Android, Back should first dismiss an open keyboard, then dismiss the sheet on the next press. Restore focus to the opening control when the sheet closes. |
| Illustrations and feedback | Use the installed `expo-image` for the walkthrough asset, with a still version for reduced motion. Use Reanimated for presses and row transitions. Use `expo-haptics` for a single confirmation after a successful save or approval, paired with visible feedback. [Expo Image](https://docs.expo.dev/versions/v57.0.0/sdk/image/) · [Expo Haptics](https://docs.expo.dev/versions/v57.0.0/sdk/haptics/) |

**Device acceptance:** On a cutout Android phone and a notched iPhone, open Home, change the theme in Settings, open Add Expense, type a note, dismiss the keyboard, and return to Home. Repeat with the phone theme opposite the app theme. Watch the clock and battery during transitions, check the top row for overlap or double padding, and tap the last visible action above the gesture area. Capture the Android three-button case separately. Record which checks ran on hardware, an emulator, or a simulator.

## Review before handoff

- Test the three user journeys above in light and dark mode. Check small screens, large system text, long book names, the software keyboard, and amounts above ₹1 lakh. Allow labels to wrap before clipping important amounts.
- Give icon buttons accessible names and generous touch targets. Announce selected filters and save failures. Pair every colour-coded state with meaningful text. Respect reduced-motion preferences.
- Follow the repository’s Expo SDK documentation instructions before editing native-facing code. Run `npx expo lint`, `npx tsc --noEmit`, and `npm test -- --runInBand`. Add regression coverage for budget arithmetic, book isolation, and filters.
- Provide the branch or commit and run instructions. Include light and dark screenshots of Home and Insights, plus filtered history and an over-budget card.
- **Record motion for review.** Capture the save checkmark and failed-save retry, Inbox approval through row collapse, and the coins entering the envelope with the updated practice balance. Include a tap on a weekly chart day and its resulting transaction list. Demonstrate one reduced-motion run. Use demo data so recordings can be shared.
- Include lint, typecheck, test, and web export results. List the devices or simulators used and any platforms, cloud flows, or animations that still need verification. The reviewer should be able to reproduce each clip from the supplied revision.

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/logo/logo-dark.png">
    <img src="assets/branding/logo/logo-light.png" width="300" alt="Zenny">
  </picture>

  <h1>How much can I spend today?</h1>

  <p>A personal budget app for everyday spending, upcoming bills and shared expenses in India.</p>

  <p>
    <a href="#see-zenny-in-action">Screens</a> ·
    <a href="#try-it-locally">Quick start</a> ·
    <a href="#where-your-data-lives">Privacy</a> ·
    <a href="#android-releases">Android releases</a> ·
    <a href="https://github.com/shivampatkar/zenny/releases">Downloads</a>
  </p>
</div>

## The problem

Your account shows **₹5,000**. Rent is due next week, you just spent ₹250 on groceries, and a friend still owes you for dinner. How much can you spend without dipping into rent?

A bank balance tells you what you have right now. A list of transactions tells you where it went. The missing piece is how much of that balance **already has a job**.

## How Zenny works

Zenny lets you set aside money for commitments, then divides what’s left across the remaining days of the month. Try the same example on **Home → Try a practice budget**. The four-step walkthrough uses sample amounts and leaves your actual accounts untouched.

| What you do | Account balance | Reserved for rent | Spendable |
| --- | ---: | ---: | ---: |
| Add your opening balance | ₹5,000 | ₹0 | ₹5,000 |
| Reserve next week’s rent | ₹5,000 | ₹2,000 | ₹3,000 |
| Record groceries | ₹4,750 | ₹2,000 | **₹2,750** |

With **10 days left**, the Home screen would show **₹275 safe to spend today**. Reserving rent changes the estimate without moving money out of your bank account.

<details>
<summary><strong>How the daily estimate is calculated</strong></summary>

1. Add balances from active accounts you’ve included in spending.
2. For each active reserve, subtract payments already recorded against it this month from its monthly hold. Each remaining hold has a minimum of zero.
3. Subtract those remaining holds from the included balances. This is your spendable balance.
4. Divide a positive spendable balance by the calendar days left, including today. Round down to the nearest paisa. If the balance is negative, the breakdown shows the deficit and the daily estimate stays at ₹0.

The estimate depends on the balances, reserves and payments you record. Category budgets track spending against limits separately. See the [calculation](src/features/reserves/spendable.ts) and [test cases](src/features/reserves/spendable.test.ts).

</details>

## See Zenny in action

<div align="center">
  <img src="assets/images/review/redesign_home_light.png" width="30%" alt="Home in light mode showing the daily estimate, spendable balance and quick actions">
  <img src="assets/images/review/redesign_insights_dark.png" width="30%" alt="Insights in dark mode showing weekly activity and spending by category">
  <img src="assets/images/review/redesign_filtered_history.png" width="30%" alt="Transaction history with filters applied">
</div>

<p align="center">
  <a href="assets/images/review/redesign_home_dark.png">Dark Home</a> ·
  <a href="assets/images/review/redesign_insights_light.png">Light Insights</a> ·
  <a href="assets/images/review/redesign_over_budget_light.png">Over-budget example</a>
</p>

| Everyday question | Where to go |
| --- | --- |
| Can I afford dinner tonight? | **Home → View breakdown** shows which accounts and reserves contribute to the daily estimate. |
| Am I spending too much on food? | **Monthly budgets** lets you set a category limit. **Insights** shows spending by category and day. |
| Where did that ₹450 go? | Open **Recent activity → View all**, filter the history and inspect the transaction. |
| Did I already log that UPI payment? | **Inbox** collects supported Kotak alerts on Android for review. Check the amount and category, then approve or dismiss. |
| Who paid for dinner last time? | **Udhaar** tracks what you owe and what friends owe you. Share a reminder, show a UPI QR code or mark entries settled. |

**Watch short demos** · [Reserve rent](assets/images/review/clip_walkthrough_coins.webp) · [Explore a week](assets/images/review/clip_weekly_chart.webp) · [Approve an Inbox item](assets/images/review/clip_inbox_approve.webp) · [Save an expense](assets/images/review/clip_save_and_retry.webp)

## Try it locally

Use **Node.js 24 LTS** (24.3 or later in the 24.x line), npm and Git. The fastest way to explore the interface is the web demo.

```sh
git clone https://github.com/shivampatkar/zenny.git
cd zenny
npm ci
npm run web
```

Open **Home → Try a practice budget**. After the walkthrough, add an expense, open **Insights** and select a day in the weekly chart. A device book includes sample data, so you can explore the flow without Supabase credentials.

### On a phone

Run `npx expo start` to start Metro. Use a compatible Expo client for the core screens. **Android bank capture requires a native Zenny build** containing the [notification capture module](modules/notification-capture). Expo Go and the web demo cannot receive these alerts.

On a supported Android build, open **Inbox → Enable Kotak Auto-Capture** and follow the notification access prompt. SMS capture requires separate Android permissions. The current parser targets Kotak Bank UPI messages and Kotak811 notifications. You can always enter transactions manually.

## Where your data lives

| Data | Storage and controls |
| --- | --- |
| Device book | Local app storage. Sample entries and changes belong to the device book. Clearing app or browser data can remove them. |
| Cloud book | Sign in with email and password to work with records in Supabase. Treat the device book and cloud book as separate books. |
| Bank alerts | Raw captures are stored locally. Review the suggested transaction before approving it. Capture logs can contain sensitive message text. |
| Exports | **Settings → Export Transactions (CSV)** creates a readable transaction file. Keep exported files private. A CSV covers transactions only. |

On supported devices, enable **Settings → Biometric App Lock** to require a device authentication check when opening Zenny. Appearance options include light, dark and system themes.

### Optional cloud setup

1. Create a Supabase project. Apply [0001_init.sql](supabase/migrations/0001_init.sql) followed by [0002_monthly_budgets.sql](supabase/migrations/0002_monthly_budgets.sql) to a fresh database.
2. Copy [.env.example](.env.example) to `.env` at the repository root. Fill in the project URL and publishable key.
3. Create an email/password test user in Supabase Auth. Restart Metro and sign in from Settings.

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

Anything prefixed with `EXPO_PUBLIC_` is visible in the distributed app. **Never put a Supabase service role key or Expo access token in these variables.**

## Inside the project

Zenny uses **Expo SDK 58**, **React Native 0.88**, **React 19** and **TypeScript**. Expo Router handles navigation. TanStack Query and Zustand manage data and UI state. Reanimated, Gesture Handler and Gifted Charts power motion, swipe actions and charts.

| Directory | What lives there |
| --- | --- |
| [src/app](src/app) | Routes, tab navigation, forms and settings |
| [src/features](src/features) | Accounts, ledgers, transactions, budgets, reserves, capture, insights and Udhaar |
| [src/components](src/components) and [src/theme](src/theme) | Shared controls, navigation, feedback and design tokens |
| [src/lib](src/lib) | Money and date helpers, query client and Supabase configuration |
| [modules/notification-capture](modules/notification-capture) | Native Android integration |
| [supabase/migrations](supabase/migrations) | Database schema and access policies |
| [assets/branding](assets/branding) | App icons, logos and splash artwork |

### Check a change

```sh
npm run lint
npx tsc --noEmit
npm test -- --runInBand
node --test scripts/release-checks.mjs
npx expo install --check
npx expo-doctor
```

[CI](.github/workflows/ci.yml) runs on branch pushes and pull requests. For changes to money calculations, include a test with amounts in paise. For capture changes, use synthetic messages and check both approval and dismissal.

## Android releases

For an existing build, open [GitHub Releases](https://github.com/shivampatkar/zenny/releases) and look for the versioned APK under **Assets**. The instructions below are for maintainers publishing a new build.

<details>
<summary><strong>One-time setup for maintainers</strong></summary>

1. Install GitHub CLI and run `gh auth login` for GitHub.com. Use an account that can read repository secret names and push branches, tags and workflow files. Enable GitHub Actions.
2. Create an Expo access token with build access to the linked EAS project. Run `gh secret set EXPO_TOKEN --repo shivampatkar/zenny` and paste the token into the hidden prompt.
3. Set both public Supabase variables in the EAS **production** environment. The release workflow checks for them before starting a build.
4. Confirm the Android package ID `com.shivampatkar.zenny`. Run `npx eas-cli@latest credentials -p android` and select the `apk` profile to configure the remote signing key. Updates require the existing package ID and signing key.
5. For existing installs, use `npx eas-cli@latest build:version:set -p android` to ensure the remote version code is at least the last distributed code. [EAS](eas.json) increments it for each build.

</details>

### Publish and download

Start from a clean `main` branch. **The release command pushes every pending commit on main and the new version tag.** Review the outgoing commits and preview the version first.

```sh
git fetch origin
git log origin/main..HEAD --oneline
npm run release -- --dry-run
```

| Command | Result |
| --- | --- |
| `npm run release` | First release from 1.0.0 goes to 1.1.0. Subsequent runs increment the patch version. |
| `npm run release:minor` | Increment the minor version, for example 1.1.3 → 1.2.0. |
| `npm run release:major` | Increment the major version, for example 1.2.0 → 2.0.0. |
| `npm run release:download -- v1.1.0` | Download an existing release again without starting a build. |

The [release script](scripts/release.mjs) updates the app and npm versions, commits them and pushes the branch and tag together. The [release workflow](.github/workflows/release.yml) runs CI, requests a signed Android APK from EAS and publishes the APK, SHA-256 checksum and generated notes to GitHub Releases. The script waits for success and verifies the download before placing it in `releases/`, for example `releases/Zenny-v1.1.0.apk`.

Release assets follow repository visibility. Anyone who can access a release can download its APK.

### Troubleshooting

| Symptom | What to check |
| --- | --- |
| No bank alerts in the Inbox | Check the Android build, notification access, SMS permissions and supported message format. |
| Cloud sign-in fails | Check the two public variables, the Supabase Auth user and the migration order. Restart Metro after editing `.env`. |
| Git rejects the release push | Fix the Git error and retry the exact atomic push printed by the script. The local version commit and tag already exist. |
| A release job fails | Inspect [Actions](https://github.com/shivampatkar/zenny/actions). Retry failed jobs after fixing configuration. Use a new version for a code change. |
| The terminal closed during a build | Check Actions first. Once publishing finishes, use `release:download` with the original tag. |

## License

See the [MIT license](LICENSE) included in this repository.

# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

Zenny uses Expo SDK 58. Use Node 24 LTS (24.3 or later in the 24.x line). Rebuild the Android development client after upgrading the SDK to include Zenny’s notification capture module.

1. Install dependencies

   ```bash
   npm ci
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Android releases

Use Node 24, Git and GitHub CLI. This repository releases from a clean local main branch to shivampatkar/zenny. A release pushes **all** pending main commits and a version tag. Check `git log origin/main..HEAD --oneline` first.

### One-time setup

1. Run `gh auth login` for github.com with a repository admin account. Make sure Git can push main, tags and workflow files. Enable GitHub Actions.
2. Create an Expo access token for an account with build access to the linked EAS project. Run `gh secret set EXPO_TOKEN --repo shivampatkar/zenny` and paste it into the hidden prompt. Keep it out of Git and chat.
3. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in the EAS production environment using the Expo dashboard. Both values are public in the APK. Never use a service role key.
4. Check the Android identifier com.shivampatkar.zenny and existing signing key before distribution. Use `npx eas-cli@latest credentials -p android` with the apk profile to set up the remote keystore. Reuse the original key for updates. For existing installations, ensure the remote version code is at least the last distributed code via `npx eas-cli@latest build:version:set -p android`. EAS increments it per build.

### Publish and download

- `npm run release -- --dry-run` previews the version without touching Git.
- `npm run release` selects 1.1.0 from 1.0.0, then patch releases.
- `npm run release:minor` and `npm run release:major` select larger bumps.

The command commits the version, pushes main and the tag together, waits for Actions and downloads the checksum-verified APK into `releases/`. GitHub Releases follow repository visibility. Anyone with access to a public release can download the signed APK.

If the push fails, resolve the Git error and retry the printed atomic push. If checks or EAS fail, inspect Actions and rerun failed jobs after correcting configuration. For code fixes use a new version. If the terminal closes, the remote workflow continues. Recover a completed download with `npm run release:download -- v1.1.0` using the desired tag.

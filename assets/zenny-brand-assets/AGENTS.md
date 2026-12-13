# Zenny branding integration

Use these assets for the existing Expo React Native app. Do not redesign screens or modify unrelated functionality. Inspect the installed Expo SDK and existing app config before editing. Assets are a clean vector reconstruction of the approved concept, not pixel-identical crops.

## Asset mapping
- app-icon/icon.png: default launcher and iOS icon, opaque 1024 square. Do not round corners manually.
- app-icon/icon-dark.png: optional dark launcher variant, only if supported by installed SDK/platform.
- app-icon/adaptive-icon-foreground.png: Android adaptive foreground; backgroundColor #514191.
- app-icon/monochrome-icon.png: Android themed icon alpha mask.
- splash/native-light.png and native-dark.png: native splash symbol, transparent; backgrounds #F7F4EF and #17161D.
- splash/splash-light.png and splash-dark.png: transparent branded lockup with tagline Money made simple. Use on an optional in-app startup screen, not as a full-screen native splash.
- logo/logo-light.png and logo-dark.png: transparent horizontal wordmarks for in-app use.
- logo/symbol-light.png and symbol-dark.png: standalone transparent symbols. SVG masters included.
- reference/: design reference only; never ship the board as an app asset.

## Expo configuration
Copy assets into the project assets/branding directory, preserve existing plugins and config. Merge these example values into the existing config (verify SDK support):
```json
{"expo":{"icon":"./assets/branding/app-icon/icon.png","android":{"adaptiveIcon":{"foregroundImage":"./assets/branding/app-icon/adaptive-icon-foreground.png","backgroundColor":"#514191","monochromeImage":"./assets/branding/app-icon/monochrome-icon.png"}},"plugins":[["expo-splash-screen",{"image":"./assets/branding/splash/native-light.png","imageWidth":160,"resizeMode":"contain","backgroundColor":"#F7F4EF","dark":{"image":"./assets/branding/splash/native-dark.png","backgroundColor":"#17161D"}}]]}}
```
Native Android splash is system constrained; do not force tagline into the masked icon. If desired, show the branded lockup immediately after native splash while real initialization completes; do not introduce artificial delay. Use existing theme state for in-app logos, system appearance for native splash. Test on a development or release build, not just Expo Go. Verify adaptive masking, contrast, startup transition and both themes.

## Palette
Light: page #F7F4EF, card #FFFFFF, balance #ECE9FA, text #24212B, secondary #625D69, primary #514191, on-primary #FFFFFF, warning #B45309, error #DC2626, info #2563EB.
Dark: page #17161D, card #211F28, balance #2A2638, text #F5F1EA, secondary #BDB6C6, primary #C5B8FF, on-primary #17161D, warning #F5A524, error #F87171, info #60A5FA.
Use existing theme tokens where possible. Keep image aspect ratios (contain), no stretching. Do not tint multicolor logos.


## Required animated splash screen — ribbon unfolding
Replace the optional static in-app startup lockup with a reusable AnimatedSplash component. This section takes precedence over the earlier optional splash guidance. Inspect the existing root layout, authentication, font loading, theme provider and dependencies before implementation. Use Expo-compatible versions of react-native-reanimated, react-native-svg and expo-splash-screen; reuse installed packages. Do not add Lottie, video or a new animation framework.

### Visual and timing specification
- Use the exact filled paths, viewBox and gradients in logo/symbol-light.svg and logo/symbol-dark.svg. Do not substitute a generic stroked Z. Convert these SVG paths to react-native-svg components and progressively reveal them using animated masks or clip paths following the ribbon from upper left across the top, diagonally down, then across the bottom. Preserve the final artwork exactly; use separate reveal masks for the folded layers if needed.
- 0–850 ms: smooth ribbon reveal, with easing and fold shading appearing as the ribbon progresses.
- 650–1000 ms: lowercase zenny. wordmark fades in and translates upward approximately 10 dp. Match the supplied wordmark artwork; use its transparent asset or an accurately isolated wordmark, not a different font.
- 950–1300 ms: tagline “Money made simple.” fades in with a small upward movement. No extra text, sound, spinner or decoration during normal startup.
- Optional subtle settling scale (approximately 0.98 to 1.0) without overshoot that distorts the logo. Fade out into the ready app over approximately 150–200 ms if appropriate.
- Center the entire lockup with generous spacing, responsive sizing and safe-area awareness. Light background #F7F4EF, text #24212B, tagline #625D69; dark background #17161D, text #F5F1EA, tagline #BDB6C6. Preserve SVG gradients and theme-specific artwork.

### Startup integration
- Native splash remains static. Call preventAutoHideAsync early at module scope where appropriate for the installed SDK. Mount the themed startup overlay before hiding the native splash, and hide native splash after the overlay has laid out. Match backgrounds, symbol positioning and size to minimize flashes. If the native full symbol is visible, transition smoothly into the reveal rather than abruptly erasing it; consider a short crossfade or a matching initial reveal state.
- Keep initialization running concurrently; never add a fixed timeout to delay a ready application. The timeline is a visual target, not a mandatory minimum: shorten or finish the animation promptly when the app is ready. If initialization takes longer, hold the final lockup and use existing error/retry handling if needed.
- Preserve existing authentication and navigation logic; mount once per cold start, not on route changes or foreground resumes. Clean up animation callbacks and handle unmounts safely. Respect reduced-motion settings by showing the static lockup and transitioning immediately when ready.
- Use the native system theme until the saved app preference is available; avoid unnecessary theme flashes. Do not change the app's theme policy.

### Acceptance checks
Test on Android development/release builds (and iOS if available), not solely Expo Go. Check cold start, fast and slow initialization, signed-in/out routing, light/dark themes, reduced motion, foreground resume, and startup failures. Verify no blank frames, clipped masks, stretched logos, duplicate splash, artificial delay or navigation regressions. Compare the final frame against the supplied logo assets. Report files changed, dependencies added, tests actually run and any remaining limitations. Do not claim device verification if unavailable.

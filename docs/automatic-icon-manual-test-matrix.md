# Automatic icon manual test matrix

Run these checks in the Windows Tauri app. Site markup and redirects can change, so treat the URL list as live regression candidates and confirm the resource path in DevTools/network logs when checking a specific resolution branch.

## Windows apps

| # | App | Category / expected check |
|---:|---|---|
| 1 | Google Chrome | Classic desktop app; 256px shell icon |
| 2 | Visual Studio Code | Classic desktop app; executable icon |
| 3 | Spotify | Classic desktop app; Start Menu shortcut or executable icon |
| 4 | Mozilla Firefox | Classic desktop app; executable icon |
| 5 | VLC media player | Classic desktop app; executable icon |
| 6 | Discord | Classic desktop app; shortcut icon and target resolution |
| 7 | Steam | Classic desktop app; Start Menu shortcut |
| 8 | OBS Studio | Classic desktop app; executable icon |
| 9 | Notepad++ | Classic desktop app; executable icon |
| 10 | Microsoft Edge | Classic desktop app; shortcut / executable icon |
| 11 | Calculator | Microsoft Store app; package manifest logo |
| 12 | Microsoft Photos | Microsoft Store app; package manifest logo |
| 13 | Snipping Tool | Microsoft Store app; package manifest logo |
| 14 | Paint | Microsoft Store app; package manifest logo |
| 15 | Windows Terminal | Microsoft Store app; package manifest logo |

For a custom `.lnk`, set its Icon Location to a different `.ico`/`.exe`, add it through the installed app list, and confirm the shortcut's custom icon is selected. Also change an executable version or modified time and confirm the app icon refreshes without losing the previous image if extraction fails.

## Websites

| # | URL | Category / expected check |
|---:|---|---|
| 16 | https://github.com | Apple touch icon preferred when present |
| 17 | https://www.apple.com | Apple touch icon candidate |
| 18 | https://www.notion.so | Apple touch icon / manifest candidate |
| 19 | https://linear.app | SVG favicon candidate |
| 20 | https://simpleicons.org | SVG favicon candidate |
| 21 | https://neverssl.com | Root `/favicon.ico` fallback candidate |
| 22 | https://www.wikipedia.org | ICO/PNG favicon candidate; inspect declared sizes |
| 23 | https://web.dev | Web app manifest icon candidate |
| 24 | https://developer.mozilla.org | Web app manifest / declared icon candidate |
| 25 | https://www.microsoft.com | Web app manifest icon candidate |
| 26 | https://google.com | Redirect to canonical locale/domain; final URL-relative links |
| 27 | http://github.com | HTTP-to-HTTPS redirect; all redirect destinations revalidated |
| 28 | https://www.youtube.com | Redirect/canonicalization and large touch icon candidate |

## Manual behavior checks

1. Add one app and one website. Confirm the add action returns immediately, shows the themed skeleton, then fades in the icon.
2. Close and reopen Fudge. Confirm cached icons show before any network request completes.
3. Refresh a website icon successfully, then disconnect the network and refresh again. The prior image must remain visible.
4. Turn off **Settings → Website icons → Use third-party favicon fallback**. A site with no valid first-party icon must not contact Google's favicon service.
5. Add `http://127.0.0.1`, `http://localhost`, a private LAN URL, and a public URL that redirects to a private address. The first three should be rejected; the redirect must be blocked before its destination is fetched.
6. Try a site with an SVG containing scripts or external references. It should render safely as a PNG without executing or loading external content.
7. Add several sites/apps in quick succession. Confirm work runs with no more than six concurrent icon jobs and identical sites share one in-flight fetch/cache entry.
8. Change the active theme while a letter tile or loading skeleton is visible. Its surfaces should update immediately; downloaded artwork must keep its original colors.
9. Use **Refresh icon** from a shortcut and confirm it bypasses retry backoff.

# Fudge settings audit and manual test checklist

## Feature inventory

| Area | Shipped features |
|---|---|
| Island pages | Calendar, Pomodoro, Clock, Apps & Sites, Battery, Volume, Brightness, Calculator, To-do, Finance, Gym Buddy, Prayer |
| Collapsed Island | Face, local time, battery indicator; playing-music state can show waveform, track, artwork, and optional compact content |
| Island behavior | Classic or floating style, theme preview, expanded-page carousel, feature ordering, always-on-top, keyboard expand |
| Background work | Local clock refresh; battery, volume, and brightness refresh; Pomodoro countdown and alarms; Clock alarms; cached currency-rate refresh; app/site icon lookup; Windows startup integration |
| Keyboard shortcuts | Finance quick-add (customizable, Island-focused; default `Alt+Shift+E`); Calculator sign toggle (`F9`); Gym Buddy collapse (`Escape`) and complete set (`Space`); keyboard expansion and navigation |
| Permissions | No camera, microphone, or notification permission is requested by the shipped Island features. Windows startup and window behavior are controlled through Tauri. |

### Persisted data inventory

| Key | Contents | Managed in Settings |
|---|---|---|
| `fudge-settings` | Versioned preferences listed below | Yes |
| `island-theme` | Legacy theme preference, migrated into `fudge-settings` | Migration only |
| `fudge-app-shortcuts` | Pinned apps and sites | Managed in Apps & Sites |
| `fudge-calendar-v1` | Local calendar entries | No |
| `fudge-clock-alarms`, `fudge-clock-zones` | Clock alarms and saved time zones | No |
| `fudge-currency-rate-cache` | Cached currency conversion rates | No |
| `fudge-finance-v2`, `fudge-finance-records` | Finance records and legacy records | Finance page; legacy data is migrated |
| `fudge-todo-v1` | To-do entries | No |
| `fudge-gym-buddy-v1` | Gym Buddy settings and workout history | Gym Buddy page |
| `fudge-chat` | Local chat history | Clearable from Privacy & Data |
| App data `icons/` directory | Cached app and website icons | Clearable from Apps & Sites |

## Settings inventory and outcome

| Setting/control | Key, default | Outcome |
|---|---|---|
| Launch at startup | `launchAtStartup`, on | Applies through the Windows autostart plugin |
| Keep Island on top | `alwaysOnTop`, on | Applies to the native Island window |
| Island pages and order | `expandedIslandFeatures`, all shipped pages in default order | Per-page visibility and ordering from Island settings/sidebar |
| Island theme and style | `islandTheme`, Classic Black; `islandStyle`, classic | Live preview and live application |
| Collapsed content | `collapsedContent`, face and time | Live; at least one and at most two indicators remain enabled |
| Music content | `musicContent`, waveform, track, artwork | Live; required playback content remains enabled |
| Wave color and motion | `waveColor`, `#ff637d`; random and animated on | Live; animation honors reduced motion |
| Interface sound effects | `uiSoundVolume`, 90% | Live |
| Pomodoro cycle and durations | 4 sessions; 25/5/15 minutes | Live, bounded values |
| Pomodoro alarms | Digital sound; alarm and countdown volume 100% | Live; alarm preview available |
| Clock alarms | Digital sound; volume 100% | Live; alarm preview available |
| Reduced motion | `reduceMotion`, off | Live CSS and Island transition preference |
| Finance quick-add shortcut | `financeQuickAddShortcut`, `Alt+Shift+E` | Capturable; reserved-key conflicts rejected |
| Finance country and privacy | `financeCountry`, Philippines; `financeAmountsHidden`, off | Currency formatting and amount masking apply live |
| Third-party favicon fallback | `allowThirdPartyFaviconFallback`, on | Live; hostname may be sent to Google's favicon service |
| Morning/evening prayer text | `dailyPrayers`, built-in morning and evening prayers | Editable live; each prayer has a button to restore its built-in default |
| Icon cache | No preference | Native cache-clear action |
| Local data | No preference | Export, clear chat, and confirmed clear-all actions |
| Reset preferences | No preference | Per-section defaults and confirmed all-settings reset |
| Version | Package version | Read-only |

## Gap report

### Features without a suitable setting

- Monitor/position selection, start minimized, Island size, hover/expand behavior, fullscreen behavior, animation speed, and collapsed-indicator crowding limit.
- Audio input/output device selection, noise handling, and microphone meter; no live microphone feature exists to configure.
- Meeting/calendar service connection, join reminders, auto-mute, and meeting recording indicators; no meeting UI is shipped.
- Chat notification preferences and retention policy; chat history is local and can be cleared.
- Hand Control/MediaPipe options; Hand Control is not present in the shipped app.
- Notification toggles/quiet hours, text scaling/contrast modes, update controls, logs/diagnostics, and developer options.

### Existing settings that are partial or platform-limited

- Startup and always-on-top require the Windows desktop build; browser previews explain the limitation.
- Finance quick-add is window-focused, not a Windows-global shortcut.
- Theme choices change the Island; the Settings shell itself currently uses the existing dark styling.
- Permission status/open-Windows-settings controls are omitted because the shipped features do not request those permissions.

### Hardcoded values not promoted to preferences

- Island geometry and monitor placement, polling intervals, transition timing, and currency refresh timing.
- Feature-specific data schemas and limits (for example pinned shortcut capacity and existing workout configuration).
- Finance conversion is display formatting only; selecting a currency does not convert stored amounts.

### Inconsistencies addressed or left intentionally

- Settings storage is consolidated under versioned `fudge-settings`; legacy theme storage is migrated.
- Alarm settings are grouped under Audio; page visibility remains on each feature page.
- Advanced contains the all-preferences reset, while section resets are available in the active section.
- Unsupported controls were not added as decorative settings.

## Settings map

| Group | Controls and defaults |
|---|---|
| General | Launch at startup (on) |
| Island | Always on top (on); show/hide and reorder carousel pages |
| Appearance | Six live Island theme previews; classic/floating style; idle and music content; waveform color/randomization/animation |
| Audio | Interface sounds (90%); Clock and Pomodoro alarm choices/volumes; Pomodoro start sound volume (100%) |
| Accessibility | Reduce motion (off); keyboard-accessible settings and feature reordering |
| Feature pages | Page visibility; Prayer title/text for morning and evening with default restore; Pomodoro cycle and durations; Finance country/amount masking; Apps & Sites fallback/cache |
| Shortcuts | Finance quick-add key capture and conflict detection; read-only contextual shortcuts |
| Privacy & Data | Export local storage, clear chat, clear all local data |
| Advanced | Confirmed reset of all preferences |
| About | Installed version |

Audio device selection and unavailable product areas were not added because they cannot be wired to shipped functionality. Feature data remains within its feature page rather than duplicating management controls in Settings.

## Implementation map

- Schema, validation, version migration, defaults, reset: `lib/fudge-settings.ts`
- Persistence, migration-on-read, cross-window updates, visible storage errors: `lib/use-fudge-settings.ts`
- Sidebar, searchable controls, section navigation, reset confirmation, per-feature controls: `app/settings/page.tsx`
- Shared shortcut normalization/conflict detection: `lib/hotkeys.ts`
- Live Island settings, autostart, always-on-top, timers and data-clear reload: `app/island.tsx`
- Prayer content defaults and Island rendering: `components/prayer-island-tool.tsx`
- Theme/reduced-motion application: `components/island-theme-provider.tsx`, `app/globals.css`
- Native cache/window commands: `src-tauri/src/lib.rs`
- Focused unit tests: `lib/fudge-settings.test.ts`, `lib/hotkeys.test.ts`

## Manual test checklist

Repeat the visual and interaction checks below for each Island theme: **Classic Black**, **Clean White**, **Midnight Blue**, **Sunset**, **Violet**, and **Emerald**. Settings-shell contrast is dark-only today; a separate light/system Settings theme is not shipped.

| Check | Classic Black | Clean White | Midnight Blue | Sunset | Violet | Emerald |
|---|---|---|---|---|---|---|
| Theme preview, selected state, collapsed preview, and classic/floating style | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Appearance: idle indicators, music content, waveform color/randomization/animation | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Island: always-on-top state, page visibility, page ordering, keyboard reorder | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| General startup toggle in Windows; browser limitation message | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Audio: interface volume, Clock/Pomodoro alarm choices, preview, and volumes | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Accessibility: reduced motion and keyboard focus visibility | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Feature pages: Prayer edits/default restore, Pomodoro cycle/durations, Finance country/masking, Apps fallback/cache | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Shortcuts: capture, Escape cancellation, invalid/conflicting keys, persistence | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Privacy & Data: export, clear chat in the open Island, confirm/cancel/delete all | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Section reset and confirmed all-preferences reset | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Search: each result opens and highlights the matching control; empty result state | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

Additional persistence checks:

- Change a setting in the Settings window and confirm the Island updates without restart; close/reopen the app and confirm it persists.
- Reorder pages in the Island sidebar and confirm the carousel uses the same order.
- Disable collapsed content options and confirm at least one remains enabled; confirm the collapsed Island stays within its supported layout.
- Confirm each feature page can be shown/hidden, including pages without additional settings.
- Confirm Finance country changes formatting without converting existing amounts.
- Confirm icon-cache clearing reports success/failure and icons are fetched again when needed.
- Confirm data export contains Fudge-owned local storage only; clear-all preserves no Fudge-owned local storage.

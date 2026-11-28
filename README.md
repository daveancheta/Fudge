# Fudge

Fudge is an offline Windows desktop companion. Its always-on-top island keeps a simple focus timer, local app shortcuts, and supported Windows media controls close by.

## What you can do

- Start and stop a local focus timer with `start focus mode` and `stop focus mode`.
- Ask Fudge to list installed apps, or open and close an app by name.
- Open Fudge Settings and control supported Windows media sessions from the island.
- Keep appearance settings and chat history in local browser storage. The island stays centered at the top of the screen.
- Enable spoken replies using the system speech engine.

Fudge does not include AI features, cloud services, accounts, cloud sync, camera analysis, screen capture, web search, or online speech transcription. Local commands and the focus timer do not require an internet connection. Internet access is only needed to download the app or check for updates outside the app.

## Download and install

Download Fudge for Windows:

- [Download the recommended setup installer (.exe)](public/downloads/Fudge_0.1.0_x64-setup.exe)
- [Download the Windows Installer (.msi)](public/downloads/Fudge_0.1.0_x64_en-US.msi)

Run the installer and then launch Fudge. Installed production builds register Fudge to start automatically with Windows.

## Requirements

- Windows desktop environment supported by Tauri 2 and its WebView2 runtime.
- For building from source: Node.js/npm, Rust 1.90 or newer, and the Windows build tools required by Tauri.

## Developer setup

Install JavaScript dependencies:

```bash
npm install
```

Run the web app:

```bash
npm run dev
```

Run the desktop app in development:

```bash
npm run tauri dev
```

Build the Windows installers:

```bash
npm run build:tauri
npm run tauri build
```

`npm run build:tauri` creates the static frontend assets for Tauri. `npm run tauri build` packages the desktop application and installers.

## Technology stack

- **Desktop shell:** Tauri 2 with a Rust native layer. Windows integrations provide installed-app commands and Windows media-session controls.
- **UI:** Next.js 16 with React 19 and TypeScript; Tailwind CSS 4 for styling.
- **Desktop delivery:** Tauri static frontend export, packaged as Windows installers.
- **Local persistence:** browser local storage for chat history and settings.

Fudge is a local Windows desktop island focused on simple task timers, local app shortcuts, spoken replies from the system speech engine, and desktop media controls. The website is a download page and illustrative demo.

<div align="center">

# Audio Recorder

**Record one app's audio — not the whole system.**

[English](./README.md) | [简体中文](./README.zh-CN.md)

[![Version](https://img.shields.io/badge/version-0.1.0-blue)](https://github.com/okazaki112/audio-recorder/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%20%2F%2011-lightgrey)](https://github.com/okazaki112/audio-recorder/releases)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Build](https://img.shields.io/badge/build-GitHub%20Actions-2088FF)](../../actions)

🎙️ A free, open-source per-application audio recorder for Windows. Capture audio from a specific running app, mix in your microphone, and save it as MP3 — without picking up system-wide noise.

</div>

## Table of Contents

- [Why Audio Recorder](#why-audio-recorder)
- [Features](#features)
- [Quick Start](#quick-start)
- [Usage](#usage)
- [Build from Source](#build-from-source)
- [Testing & Checks](#testing--checks)
- [Architecture](#architecture)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Releases](#releases)
- [License](#license)

## Why Audio Recorder

Recording a meeting, a browser tab, or a game usually means capturing your entire system — including notifications and unrelated apps. Audio Recorder taps **only the process you choose**, so the output contains exactly the audio you want. Need to add commentary? Mix in your microphone with one toggle.

| Pain point | How this project solves it |
|---|---|
| System-wide capture includes noise | Per-process loopback on Windows (WASAPI / process loopback) |
| Need voice + app audio together | Optional microphone mixing into a single MP3 |
| No lightweight recorder | Small Tauri 2 desktop app, no Electron runtime |
| Hard to find a specific app | Searchable, categorized process picker with icons |

## Features

| Feature | Description |
|---|---|
| Per-application capture | Record only the audio from a selected running process |
| Microphone capture | Record from the default input device via `cpal` |
| Mic + app mixing | Combine both sources into one MP3 (meeting + commentary) |
| MP3 output | On-the-fly encoding with `mp3lame-encoder` |
| Live VU meter | Real-time audio level feedback |
| Process picker | Searchable list grouped into browser / meeting app / other |
| System tray | Quick access without keeping the window open |
| Configurable output | Set a persistent default recordings folder in the app; override per session |
| Open recordings folder | Always-available shortcut; reveal the just-finished MP3 in Explorer; also in the tray menu |

![Audio Recorder UI](ui.png)

## Quick Start

**Requirements:** Windows 10/11. Standard user permissions are sufficient; microphone access follows Windows privacy settings.

| Channel | Download |
|---|---|
| Stable release | [Latest Release](https://github.com/okazaki112/audio-recorder/releases/latest) |
| Nightly build | [Nightly prerelease](https://github.com/okazaki112/audio-recorder/releases/tag/nightly) |

Install the downloaded `.msi` or `-setup.exe`. The installer uses a fixed upgrade code, so newer versions find and overwrite the existing installation automatically.

## Usage

1. Launch the app and open the process list.
2. Search for and select the application to record.
3. Enable **Mix microphone** if you want to add your voice.
4. Press **Record**, then **Stop** when finished.
5. The MP3 is saved to the default recordings folder. Use **Default folder…** to change and persist that folder; **Save to…** affects only the current recording.
6. Use **Open folder** at any time to inspect the target location. After a recording, click **Reveal file** in the result bar to select the new MP3 in Explorer; if the file was moved or deleted, the folder opens instead.

## Build from Source

```powershell
cd window_
npm ci
npm run tauri:dev      # development
npm run tauri:build    # production installers
```

To produce a packaged release with the copy step, run the included PowerShell script (Windows PowerShell 5.1+):

```powershell
.\发布.ps1
```

Installers are written to `window_\发布版\<version>\`.

**Prerequisites:** Node.js 18+, npm, Rust stable (1.77+), and Visual Studio Build Tools with the *Desktop development with C++* workload.

## Testing & Checks

```powershell
cd window_
npm run typecheck                 # tsc --noEmit
npm run build                     # type check + Vite production build
cd src-tauri
cargo test --lib                  # Rust unit tests
```

| Check | Command | Gate |
|---|---|---|
| Frontend type check | `npm run typecheck` | must pass |
| Production build | `npm run build` | must pass |
| Rust unit tests | `cargo test --lib` | must pass |
| CI build workflow | GitHub Actions on branch push / PR, including full packaging | must be green |
| CI release workflow | GitHub Actions on push to main / tag | must be green |

## Architecture

<details>
<summary>Project layout and modules</summary>

This repository contains a single Tauri 2 project under `window_/`.

```
window_/
├── src/                    # React 18 + TypeScript frontend
│   ├── App.tsx             # layout, permission gate, event wiring
│   ├── api.ts              # typed invoke/listen wrapper
│   ├── store.ts            # zustand state
│   └── components/         # process list, controls, VU meter, permission gate
└── src-tauri/              # Rust backend
    └── src/
        ├── commands.rs     # Tauri commands
        ├── capture/        # Windows WASAPI process-loopback capture
        ├── mic.rs          # microphone input (cpal)
        ├── mixer.rs        # sample-rate handling and mixing
        ├── encoder.rs      # MP3 encoding and ID3 metadata
        ├── process_list.rs # process enumeration and categorization
        └── tray.rs         # system tray icon and menu
```

**Tech stack:** Tauri 2 (`dialog`, `fs`, `opener`, `process` plugins) · Rust (`cpal`, `windows`, `mp3lame-encoder`, `crossbeam-channel`, `sysinfo`, `tracing`) · React 18 + TypeScript · Vite · zustand.

**Data flow:** the frontend calls `list_recordable_processes`; the user picks a process and optionally enables mic mixing; `start_recording` launches the capture backend, mic stream and mixer, feeding PCM into the MP3 encoder; audio levels are emitted on the `audio-level` event; `stop_recording` flushes the encoder and returns the output path and duration. `open_recordings_dir` resolves the target in Rust (folder or file reveal) and launches `explorer.exe /select,`; the frontend only passes an optional file path.

</details>

## Known Limitations

<details>
<summary>Current constraints</summary>

- Windows only — the macOS project has been removed from this fork.
- Installers are **unsigned**; Windows SmartScreen may warn on first install.
- Per-process capture depends on the WASAPI process-loopback backend; not every audio source can be isolated.
- Microphone capture requires a working default input device.

</details>

## Roadmap

- [x] Per-application audio capture on Windows
- [x] Microphone mixing and MP3 encoding
- [x] Chinese UI and Windows-only packaging
- [x] Automated Windows Release via GitHub Actions
- [x] Open the recordings folder and reveal the just-finished file
- [ ] Code signing for installers
- [ ] Automatic update checks

## Releases

Prebuilt installers are published on the [Releases page](https://github.com/okazaki112/audio-recorder/releases). Stable versions use the `fork-v*` tag namespace; `nightly` is a rolling prerelease built from `main`. See [RELEASE_NOTES.md](RELEASE_NOTES.md) for the latest release notes.

## License

Released under the [MIT License](LICENSE) — free forever, for any use (personal or commercial), provided the copyright notice is retained. The software is provided "as is", **use at your own risk**.

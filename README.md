<div align="center">

<img src="docs/coffee.png" alt="whattokens" width="128" height="128" />

# whattokens

**How much context will that folder eat?**

A tiny native desktop app that scans any directory and tells you how many tokens, characters and bytes it will consume — across every major LLM family. Fully offline.

![platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-blue)
![license](https://img.shields.io/badge/license-MIT-green)
![tauri](https://img.shields.io/badge/Tauri-2.x-orange)
![rust](https://img.shields.io/badge/Rust-1.77+-red)

</div>

---

## Why

You're about to drop a whole repo into Claude / GPT / Gemini and you have no idea if it fits. Or you want to know how much your `.md` vault would cost to embed. Or you're just curious which models actually have the budget for "the entire codebase, please."

`whattokens` answers that in two seconds: pick a folder, get a single honest number plus a per-model breakdown showing how much of each model's context window the folder would occupy.

## What it shows

- **Files**, split into text and binary (binary detected by null byte in the first 8 KB)
- **Size on disk**, human-readable and exact
- **Characters**, counted as UTF-8 code points
- **Tokens (general)** — a single ballpark number using `chars / 4`
- **Per-model estimates** for every popular LLM, each with a bar showing context-window utilization that turns yellow above 70% and red above 100%

Models currently covered: Claude Opus / Sonnet / Haiku 4.x, GPT-5, GPT-4o, o3, GPT-4 Turbo, Gemini 2.5 Pro / Flash, Llama 3.3, Mistral Large 2, DeepSeek V3 / R1, Grok 4, Qwen 3.

## Accuracy

Tokens-per-character ratios are calibrated per tokenizer family from public benchmarks. Expect ±5% on English / mixed text, more on CJK or heavy code. No tokenization libraries are bundled — the app is small, fast and runs entirely offline. If you need exact counts, hit the provider API directly.

## Install

Grab the bundle for your platform from the [Releases](https://github.com/Arti-Ko/whattokens/releases) page:

- macOS — `.dmg` (Apple Silicon + Intel)
- Windows — `.msi` or `.exe`
- Linux — `.AppImage` or `.deb`

### macOS: unsigned app

The app isn't signed with an Apple Developer ID, so Gatekeeper will warn on first launch. Either right-click the app → **Open** → **Open**, or clear the quarantine flag:

```bash
xattr -dr com.apple.quarantine /Applications/whattokens.app
```

### Auto-update

whattokens checks GitHub for new releases on launch. When one is available, a banner appears at the top of the window with **Обновить и перезапустить** — it downloads the signed update, installs it and relaunches. Releases are signed with an updater key; only builds signed by the project key are accepted.

Or build from source (see below).

## Build from source

Requirements: Node 20+, pnpm 9+, Rust 1.77+, Xcode CLT (macOS) or MSVC (Windows).

```bash
git clone https://github.com/Arti-Ko/whattokens.git
cd whattokens
pnpm install
pnpm app          # dev mode with hot reload
pnpm app:build    # production bundle in src-tauri/target/release/bundle/
```

## Tech

- **Tauri 2** — native window, ~10 MB binary, no Electron weight
- **Rust** — recursive directory walk with `walkdir`, parallel file reads with `rayon`
- **TypeScript + Vite** — frontend, zero framework, vanilla DOM
- **No telemetry.** Folder scanning runs entirely offline — the only network request is a release check against GitHub on launch (no folder data ever leaves your machine).

## CLI bonus

There's also a zero-dependency Node CLI in [`calc.js`](calc.js) that prints the same numbers in the terminal:

```bash
node calc.js /path/to/folder
```

## License

MIT

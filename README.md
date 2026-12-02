# Niyin Music

[![Build](https://github.com/anarbot66/niyin-music-player/actions/workflows/build.yml/badge.svg)](https://github.com/anarbot66/niyin-music-player/actions/workflows/build.yml)

**A desktop music player built around your own music library.** Niyin Music brings playlists, listening history, and a focused player experience together in a polished Windows desktop app.

> Portfolio project — built with Tauri 2, React, TypeScript, and Rust.

## Features

- Scan and play audio files from folders on your computer.
- Create and rename playlists, choose cover art, and share playlists as `.niyin` archives.
- Keep favorites and a listening history close at hand.
- Switch between full, compact, and iPod-inspired player layouts.
- Choose light or dark appearance, sorting, and startup preferences.
- Keep your library and preferences on your device.

## Getting started

### Requirements

- Node.js 22 or later with npm
- Rust stable toolchain
- Tauri 2 prerequisites for your operating system. On Windows, install Microsoft C++ Build Tools and WebView2.

### Run in development

```bash
npm ci
npm run tauri -- dev
```

### Build

```bash
npm run build
npm run tauri -- build
```

The frontend build is also available on its own with `npm run dev` and `npm run build`.

## Project structure

- `src/` — React and TypeScript application
- `src-tauri/` — Tauri desktop shell and Rust code
- `public/` — static frontend assets

## Privacy

Niyin Music plays files from folders you select. Your library state and preferences are stored locally by the app. Playlist archives are created when you choose to export them.

## License

No open-source license has been selected yet. All rights are reserved unless the project owner adds a license.


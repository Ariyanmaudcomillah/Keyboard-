# Typing Master Pro — Multilingual Offline Tutor

An offline-first Windows desktop touch-typing tutor built with **TypeScript**, **React**, **Vite**, **Electron**, **SQLite (`sql.js`)**, **Tailwind CSS**, and **Three.js** for interactive 3D finger guidance.

---

## Key Features

- **100% Offline Operation**: Works without an internet connection, online account, cloud database, or API key after installation. All fonts (`Noto Sans`, `Noto Sans Bengali`, `Noto Naskh Arabic`, `Noto Nastaliq Urdu`, `JetBrains Mono`), SQLite WASM binary, lessons, Web Audio sound effects, and 3D hand rigging are bundled locally.
- **Four Languages & Five Input Engines**:
  - **English (`en-qwerty`)**: Standard US QWERTY touch-typing curriculum.
  - **বাংলা / Bangla Phonetic (`bn-phonetic`)**: Separate stateful Romanized phonetic composer supporting vowels, consonants, কার, ফলা, রেফ, and যুক্তাক্ষর.
  - **বাংলা / Bangla Fixed (`bn-bijoy-style`)**: Configurable fixed-key layout inspired by classic desktop fixed-key typing with `g`-link conjuncts and per-key customization.
  - **العربية / Arabic (`ar-101`)**: Standard Arabic 101 keyboard with full right-to-left (RTL) text rendering.
  - **اردو / Urdu (`ur-phonetic`)**: Phonetic Urdu keyboard with full right-to-left (RTL) rendering.
- **Interactive Virtual Keyboard & 3D Articulated Human Hands**:
  - Synchronized Three.js left and right human hands with 5 independent multi-joint fingers (`MCP`, `PIP`, `DIP`) that move to the target key, press down, and return smoothly to Home Row.
  - Supports loading custom Blender `.glb` / `.gltf` hand models (see `resources/models/README.md`) and includes a 2D anatomical SVG fallback.
- **Structured Lessons, 6 Typing Games, Speed Tests, Reports & Certificates**:
  - 29 guided lessons across Beginner, Intermediate, and Advanced tiers.
  - Word Challenge, Falling Words, Speed Challenge, Accuracy Challenge, Sentence Challenge, and Timed Typing Challenge.
  - 1m / 2m / 3m / 5m / 10m / custom speed tests with Gross WPM, Net WPM, Accuracy, and history.
  - Local SQLite storage across 12 relational tables with multi-user profiles, CSV & PDF progress report exports, local milestone PDF certificates, and JSON database backup/restore.

---

## How to Download the Direct Windows `.exe` Files (No Unzip Required)

Every push to `main`/`master` or manual workflow run automatically builds both Windows 64-bit executables and publishes them directly to **GitHub Releases**:

1. Open the GitHub repository in your web browser.
2. Click **Releases** on the right sidebar (or wait ~2–4 minutes for the **Build Windows Application** workflow under the **Actions** tab to finish with a green checkmark).
3. Under **Assets**, click directly to download **`Typing-Master-Pro-Setup-1.0.0.exe`** (Windows installer) or **`Typing-Master-Pro-Portable-1.0.0.exe`** (portable, no installation required).
4. Run the `.exe` directly on Windows 10 or Windows 11 (64-bit) — no ZIP extraction needed.

### Alternative: Running Manually from GitHub Actions

1. Click the **Actions** tab, select **Build Windows Application**, and click **Run workflow**.
2. Once finished, download directly from **Releases**, or download **`Typing-Master-Pro-Setup-EXE`** / **`Typing-Master-Pro-Portable-EXE`** under **Artifacts** (GitHub Actions artifacts are always zipped by GitHub, whereas **Releases** gives direct `.exe` downloads).

### Repository Permission Note for Maintainers

The workflow in `.github/workflows/build-windows.yml` uses the built-in `GITHUB_TOKEN` with `permissions: contents: write` to attach installers to Releases. Ensure **Settings → Actions → General → Workflow permissions** allows **Read and write permissions** if your repository restricts default token scopes.

---

## Local Development

```bash
# Install dependencies
npm install

# Run unit tests (Unicode grapheme clustering, typing engine, Bangla/Arabic/Urdu layouts, SQLite)
npm test

# Type check renderer & shared modules
npm run lint

# Start Vite development server (port 3000)
npm run dev

# Build frontend + Electron main/preload scripts
npm run build
npm run build:electron

# Package Windows 64-bit Installer and Portable EXE (on Windows)
npm run build:win
```

## License

MIT License — see `LICENSE`.

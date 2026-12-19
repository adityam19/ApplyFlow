# Environment Setup Log

**Date:** 19 December 2026 (Updated after independent audit at `22:24 IST`)  
**Machine:** Apple MacBook Pro (Apple Silicon `arm64`), 16.0 GB RAM, 460 GiB SSD  
**OS:** macOS `27.3`  
**Note:** Keep all project work inside the `Apply-Flow/` directory.

---

## 1. Current Verified Environment Snapshot (19 Dec 2026, 22:24 IST)

| Component | Status | Version / Details |
| :--- | :--- | :--- |
| macOS / Arch | Present | macOS `27.3`, `arm64` |
| Memory / Disk | Healthy | 16.0 GB RAM, ~392 GiB free disk |
| Xcode Command Line Tools | **Installed** | `/Library/Developer/CommandLineTools` |
| Git | **Installed** | `git version 2.54.0 (Apple Git-157)` (`init.defaultbranch=main`) |
| Homebrew | Missing | Not installed |
| GitHub CLI (`gh`) | Missing | Not installed |
| Node.js | **Installed (user-local)** | `v24.24.0` LTS (`~/.local/node/bin/node`, SHA-256 verified) |
| npm | **Installed (user-local)** | `11.21.3` (`~/.local/node/bin/npm`) |
| Google Antigravity | Present | `2.42.0` |
| Visual Studio Code | Present | `1.151.1` (`arm64`) |
| Code0 Extension (`frigga.code0`) | **Installed** | `frigga.code0@2.3.5` (VS Code only) |
| Local CodeZero CLI providers | **Missing** | `claude`, `codex`, `copilot`, `cursor-agent`, `ollama` not installed |
| MongoDB (`mongod` / `mongosh`) | **Missing** | Not installed locally; no `MONGODB_URI` or `server/.env` configured |
| Docker | Missing | Not installed |
| Google Chrome / Safari | Present | Chrome `159.0.8154.110`, Safari |
| Port `5000` | Occupied | macOS AirPlay Receiver — API defaults to **`5001`** |
| Ports `5001`, `5173` | Active (preview) | API preview (`dev-memory-db.js --seed`) & Vite dev server |

---

## 2. Setup Actions Taken (No `sudo`, No Shell Profile Edits)

1. **Installed Node.js `v24.24.0` LTS (`darwin-arm64`) user-locally** in `~/.local/node` (checksum verified against official `SHASUMS256.txt`).
2. **Installed project-local dependencies** in `server/node_modules/` and `client/node_modules/`.
3. **Database setup:**
   - No MongoDB Atlas URI or local `mongod` is configured yet on this machine.
   - Automated tests and zero-setup preview use `mongodb-memory-server` (isolated, in-memory).
   - Persistent Atlas / local MongoDB connection is fully supported via `server/.env` (`MONGODB_URI`).
4. **Git availability verified:** Xcode Command Line Tools and `git 2.54.0` are now installed.

---

## 3. Optional Manual Steps (For Persistent DB or Global Tools)

1. **Recommended — MongoDB Atlas (persistent cloud DB):**
   - Create a free M0 cluster at https://www.mongodb.com/atlas
   - Add a database user and allow your IP address.
   - Copy `.env.example` → `server/.env`, set `MONGODB_URI=...` and a random `JWT_SECRET=...` (never commit `server/.env`).
2. **Optional — Install Homebrew, local MongoDB Community & GitHub CLI:**
   ```bash
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   brew install gh
   brew tap mongodb/brew && brew install mongodb-community
   brew services start mongodb-community
   ```
3. **Optional — Add user-local Node and VS Code CLI to your shell `PATH`:**
   ```bash
   export PATH="$HOME/.local/node/bin:/Applications/Visual Studio Code.app/Contents/Resources/app/bin:$PATH"
   ```

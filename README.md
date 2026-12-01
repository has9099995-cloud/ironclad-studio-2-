good game nice game very good game maybe like minecraft

## Controls
- **Move / Jump:** `W A S D` + `Space` (`Q`/`E` or mouse drag to rotate camera)
- **Mine / Attack:** Left-click (`V` also uses equipped tool/weapon)
- **Place Block:** Right-click or `B`
- **Inventory Pack:** Press `I` or `Tab` (or click **Inventory [I]** in the top-right HUD) to view all blocks, ores, weapons, and equip any item to your 1–9 hotbar
- **Crafting Bench:** Press `C` (or click **Craft [C]**)
- **20-Biome World Atlas & Fast Travel:** Press `G`
- **Secrets Journal:** Press `J`
- **Pause & World Seed Generator:** Press `P` or `Esc` (`F11` toggles fullscreen in the desktop app)

## Electron Desktop App & GitHub Installer Builds
Run locally in Electron:
```bash
npm install
npm run electron:start
```

Build installers locally:
- **Windows (`.exe` NSIS installer + portable):** `npm run dist:win`
- **macOS (`.dmg` + `.zip`):** `npm run dist:mac`
- **Linux (`.AppImage` + `.deb` + `.tar.gz`):** `npm run dist:linux`

### GitHub Actions Installers
Every push to `main`/`master` (or manual **Run workflow**) runs `.github/workflows/main.yml` across Windows, macOS, and Ubuntu and uploads ready-to-download installers under the **Actions** tab artifacts. Pushing a version tag (e.g. `git tag v1.0.0 && git push origin v1.0.0`) automatically attaches those installers to a GitHub Release.

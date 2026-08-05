# Asset Integration Skill

## When to Use
When adding, replacing, or reviewing game assets (sprites, audio, UI).

## Steps
1. Verify the asset has a known license.
2. Add a row to docs/ASSET_LICENSES.md with: asset name, source, license, author, notes.
3. Place the asset in the correct public/assets/ subdirectory:
   - Characters: `public/assets/characters/`
   - Maze tiles: `public/assets/maze/`
   - Endings: `public/assets/endings/`
   - UI elements: `public/assets/ui/`
   - Audio: `public/assets/audio/`
4. Verify transparency and resolution are correct.
5. Verify no Pac-Man visual references (layouts, silhouettes, colors, ghosts).
6. Update asset key constants in `src/game/assets/` if needed.
7. Test that the asset loads in PreloadScene without errors.

## Rules
- Asset replacement requires human approval.
- No copyrighted game assets.
- All assets must be tracked in the license table.

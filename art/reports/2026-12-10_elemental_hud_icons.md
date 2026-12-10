# Phase E · Elemental HUD icons

- Updated all eight 24×24 elemental icon frames and their matching tiles in the UI atlas. The atlas frame definitions stay at their current density and coordinates.
- The approved water drop uses the centered position. The wind uses a mint-green tornado and the earth uses a square stone. Locked variants keep the same silhouettes in gray.
- `tools/validate_assets.py` passed with zero errors. A pixel comparison confirmed the eight atlas regions match their source PNGs and the rest of the atlas matches the base commit.
- `npm run check` passed type checking, all 171 unit tests, and the production build.
- The existing 24×24 atlas slot is used for this polish update. The density experiment in section 3.8 is a separate deliverable. There are no GDD or runtime asset-path conflicts.

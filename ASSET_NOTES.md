# Terraform tile art · v0.16.0

All 100 catalogue entries are individually exported at 128 × 128 as lossless WebP. Base tiles are opaque; overlays preserve alpha. `assets/tiles/catalog.json` records each exact ID, its type, slot and atlas rectangle. The app reads the atlas for fewer requests. The starter reference art and deterministic sprite authoring tool live in `tools/`. To redraw, install Pillow and run `python3 tools/draw-tiles.py`.

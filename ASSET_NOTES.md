# Connected artwork — berry-palette-v1

All 100 individually generated sprites are bundled into seven WebP sheets in `assets/palette/`. `catalog.json` maps stable IDs to sheet filenames and measured, alpha-trimmed source rectangles. Sheets are mechanically packed and resized from the delivered artwork. Original art was created using the built-in image generation tool; the separate high-resolution source pack contains originals and generation prompts.

Recipes select suitable subsets. Trees, fruitless berry hosts and fruit overlays, cabins, sheds, ruins, campsites, floor details, shoreline plants, piles, bridges and safe platforms are connected. Drone, trap and alternate state art remains available for future gameplay; a landscape need not display every catalogue entry. Different state pictures are not pixel-registered animation frames.

The renderer preserves ordinary objects' aspect ratios. Bridge decks repeat central image strips along their actual crossing geometry, with end details on banks. Berry anchors and circular building colliders are approximate POC values. Review before implementing the game.

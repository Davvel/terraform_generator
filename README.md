# Harvest the Berries — starter palette v1

100 individually generated transparent object sprites, supplied as PNG 256 and WebP 512, plus seven PNG atlases and a browsable catalogue.

Extract the ZIP, then open `index.html`. The gallery works directly from disk: it embeds its metadata and uses relative image paths. Click any item to inspect it and read its stable reference ID. `catalog.json` and `catalog.csv` are the machine-readable/name lists. Reference sheets are in `preview/`.

The 100 elements comprise 12 fruitless berry hosts, 12 green/ripe fruit clusters, 12 woodland trees, 10 buildings, 12 bridge variants/components/states, 8 forest-floor objects, 10 rock elements, 8 shore plants, 8 game props and 8 landmarks. PNG and WebP versions are alternative formats of the same 100 elements, not extra unique assets.

The fruitless hosts and berry overlays are separate. The catalogue includes an illustrative layering demo. State pairs are alternative artwork, not pixel-registered animation frames. Before integration, tune berry anchors, world scale, building footprints, bridge joins, collision shapes and paired-state alignment. `collisionShape: null` means unassigned, not non-colliding. Some generated sprites have small height facets; review camera consistency when selecting the final subset.

Do not stretch trees or cabins arbitrarily. Prefer modest uniform scale and use modular bridge deck pieces for length. Rotation and scale entries are provisional authoring hints. The current engine still uses `woodland-v1`; this new `berry-palette-v1` pack is separate pending the next engine integration step.

Artwork was created using the built-in image generation tool. The generation prompt set is included. Original generated PNGs remain unchanged; image sizing, format conversion and catalogue/atlas assembly are mechanical packaging steps. Preserve stable IDs and version the palette when replacing published art.

Atlas frames are 256 × 256 cells, four columns per sheet. Use `atlasFrames` from `catalog.json`; the last sheet may have fewer rows. Transparent padding inside each sprite is retained.

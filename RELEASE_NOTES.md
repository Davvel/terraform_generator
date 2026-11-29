# v0.9.0 — Curated woodland backdrop and walkability data
GitHub summary: Reuse the existing Ancient Woodland artwork for seed 1, add a labeled scene-object overlay and matching walkability mask, reserve seeds 2–10, and retain procedural worlds from seed 11 onward.

Seed 1 now loads the existing 6,000 × 1,800 image directly. `levels/1.v1.json` contains object IDs and labels, world coordinates, sprite size, angle/orientation, opacity/transparency, lighting hint, and optional walkable surfaces. The companion alpha image marks broad meadow and bank areas; bridge and platform surfaces are expressed as JSON overrides. Use the viewer toggle to inspect the walkability layer.

Seeds 2–10 return an empty reserved-level view. Procedural generation now rejects those seeds, preventing legacy terrain from being generated accidentally. Higher seeds keep the existing behavior; seed 8827 remains registered and unchanged. The image is not regenerated, and the runtime still has no player movement/collision system.

Copy the contents of `terraform_generator/` over your repository root. Keep `config.js`. After publishing, choose **Update now**. Try seeds 1, 2–10, 11, 100 and registered 8827.

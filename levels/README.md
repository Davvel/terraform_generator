# Scripted landscape resources

The viewer first looks up the canonical seed in `levels/index.json`.

- A listed seed loads and validates its referenced JSON blueprint.
- An unlisted seed follows the current procedural generator.
- A listed resource that is missing, malformed or invalid reports an error. It is not silently replaced by a different map.

The bundled example is seed **8827**, `Quietwater Refuge`: one large lake, a dry island with a safe platform, two small ponds and another mainland refuge. Start positions, path routing, crossings and small scenery remain deterministic from its `detailSeed`. Procedural detail is built by the current engine while the authored macro geography and safe coordinates remain intact.

## Add a level

1. Copy `8827.v1.json` to `YOUR_SEED.v1.json` and change `id`, `name`, `detailSeed` and geography.
2. Add its seed to `index.json`, e.g. `"1234": {"file":"1234.v1.json","name":"My level"}`.
3. Upload both files and test that seed. The index is network-first; level JSON is cached for later use. Additional levels are available offline after first loading them. The shipped example is also precached.
4. For a revised authored map, increment `revision`, create `YOUR_SEED.v2.json`, then point the registry entry at the new filename. Publish the JSON before or together with its index change.

The initial format supports named organic **lake** shapes and dry islands. This deliberately small first compiler does not yet accept arbitrary tile placements, custom palette assets, manually drawn rivers, explicit road graphs or landmark placements. Those can be added as future schema capabilities. This release renders with the 100-element `berry-palette-v1` art catalogue; legacy `woodland-v1` blueprint palette labels remain accepted as macro-layout input.

## Blueprint fields

- `schemaVersion`: 1.
- `revision`: positive integer matching the resource revision convention.
- `id`: canonical seed as a string, matching the registry key.
- `name`: 1–80 characters.
- `generatorVersion`: `tf-geography-3`.
- `paletteVersion`: `woodland-v1`.
- `detailSeed`: numeric string. Controls fine scenery and the procedural parts of this authored scene.
- `profile`: `riverlands`, `lakes`, `marsh`, `highlands`, `orchards`, or `amber`.
- `size`: `[10000,3000]`.
- `water`: up to 32 objects with unique `id`, `kind:"lake"`, `center:[x,y]` and `radius:[rx,ry]`.
- `islands`: up to 16 objects with `id`, `in` referencing a water ID, `center` and `radius`. The compiler checks that the island fits inside its named lake.
- `safePlatforms`: 1–5 `[x,y]` positions, separated by at least 350 pixels and requiring a dry 165-pixel approach reservation.

Centres must stay within X 200–9800 and Y 200–2800. Radii must be at least 50, at most 3500 in X and 1300 in Y. Large shapes may extend beyond the map boundary. All values are declarative data; no code is executed from JSON. Unknown fields are rejected to catch authoring mistakes.

A compact level does not specify thousands of trees. The compiler combines fixed geography with the existing deterministic rules and validates accessibility before rendering. Changing engine or palette versions in future needs an explicit compatibility decision; a seed alone does not promise identical scenery across engine releases.

Level 1 revision 6 defines eight starting bases, two safe platforms, and foreground occlusion for the cottage. For gameplay, resolve collisions at the feet against the ground and selected deck masks. Draw actors in ascending foot Y order using drawSceneActor in src/scene-actors.js. Supply a reusable scratch canvas and a paint callback with its origin at the feet. Its declared width and height must contain the entire character sprite. Each actor is clipped by the cottage silhouette when its feet lie behind the front ground edge at their horizontal position. The viewer uses the same function for its moving scale figure. Pass the actual round time remaining in seconds to roundEndLights or set renderer.remainingSeconds before drawing the scene.

Pass remainingSeconds as the sixth argument to isSceneWalkable to permit safe-zone entry during the final ten seconds. Bases are spawn points only.

# Terraform Generator v0.9.0 — Curated Backdrop Trial

A static landscape PWA proof of concept for GitHub Pages. Google sign-in is required for each visit; the app adds no login database or usage tracking. Generate and explore a deterministic 10,000 × 3,000 world. Pan in four directions, double-tap/double-click toward a point, pinch/scroll or use +/−, and switch between day and night.

## What changed

- Wetlands now use a seeded wandering watercourse with branching channels and pools rather than three repeated horizontal strips. Lake basins are broader, while dry profiles stay comparatively open.
- Crossings are deduplicated by location and linked back to the routes that use them. Bridge decks render as straight, consistently scaled spans; land paths can still curve on either bank.
- Forest placement uses persistent seeded woodland districts, shaded edges and glades. Trees have separate canopy and small trunk footprints, with smaller saplings and larger mature crowns.
- Places vary their orientation and reserve an approach. The opening view now favours a populated focal place.
- Ground flowers are concentrated in open meadow areas; shoreline details are less numerous and more localized.
- The world records its engine and scenery versions. Seed-to-profile mapping, safe-count behavior, existing blueprint schema and seed 8827's authored lake/island geometry remain compatible.

The renderer still uses the existing 100 named assets from seven WebP sheets. Scale, collision footprints and berry overlays remain practical approximations based on the supplied sprites, not hand-authored collision meshes or animation frames. The generator remains a static landscape viewer; harvesting, growth simulation, traps, drone actions and NPC behavior are not implemented.

## Install this update

Extract `terraform_generator_v0.9.0_Update.zip`. Copy the **contents** of `terraform_generator/` over your existing repository root. Keep your existing `config.js`: it is deliberately omitted. Include the whole `assets/palette/` folder and `src/scenery.js`. Commit and push, wait for GitHub Pages, choose **Update now** if offered, then check the footer reads **v0.9.0**. Simulated sign-in fixtures are excluded from the ZIP.

Try 8827 (scripted lakes), 8 (riverlands), 3 (wetlands), 0 (highlands), 15 (orchards) and 4 (autumn valleys). The initial view favours a composed place near the centre of the map. Double-tap for closer inspection; Fit height returns to the overview.

## Seed and JSON behaviour

Registered seed 8827 uses its blueprint; unlisted seeds use procedural geography. The new scenery recipe changes visual output from older releases. A seed repeats within this engine/scenery version; it does not preserve an older release's exact appearance.

The macro blueprint format remains schema 1 (`tf-geography-3`). New documents can name `berry-palette-v1`; old `woodland-v1` documents remain accepted as macro layout inputs and render with the current palette. Custom per-object placement in JSON remains a future authoring extension: current blueprints control geography and safe positions, with scenery generated from `detailSeed`.

## Developer notes and verification

`src/scenery.js` owns named asset pools and composition recipes; `src/generator.js` owns seeded geography, placement constraints and connectivity; `src/renderer.js` reads atlas frames by ID. There are no image-generation calls in visitors' browsers. Keep catalogue IDs stable. Compact atlases use 384px cells and alpha-trimmed source rectangles; ordinary objects retain aspect ratio.

Run `npm test`; no npm dependencies are required. The suite covers seed determinism, all six profile identities, connectivity, crossings, berry access, the registered lake/island, PWA URLs and input controls. A passing finite seed sample is useful regression evidence, not a proof for every possible seed. Real Google sign-in and physical-phone gestures still require checks on your deployed site.

## First do this: configure Google sign-in

A Google OAuth **Web application client ID** is required. It is deliberately blank in `config.js`; there is **no guest mode or fake production sign-in**. You cannot complete a real sign-in until you supply your ID and authorize the origin.

1. In [Google Cloud Console](https://console.cloud.google.com/), create/select your own project.
2. Configure the Google Auth Platform application branding/audience as required by Google. This app needs only basic Sign in with Google identity, not access to Drive, Gmail or other Google services.
3. Create an OAuth client of type **Web application**.
4. Add your GitHub Pages **origin** under Authorized JavaScript origins, e.g. `https://david-example.github.io`. Include your custom-domain origin instead if using one. **Do not add `/terraform_generator/` to the origin.** Origins contain the scheme and hostname (and port for localhost), not a repository path.
5. Copy the public client ID ending in `.apps.googleusercontent.com` into `config.js`:

   ```js
   window.TERRAFORM_CONFIG = Object.freeze({
     googleClientId: "YOUR_CLIENT_ID.apps.googleusercontent.com"
   });
   ```

6. For local testing authorize `http://localhost:5173` as well. Use localhost, not a `file://` page. Google configuration changes may take time to apply.
7. If the Google application is in testing mode and Google requires test users for your setup, add the accounts allowed to test it. Configure the appropriate public audience before inviting everyone.

**Never add a client secret to this repository.** This callback-based static app has no server endpoint and does not need a client secret or redirect handler. Follow Google's current console instructions if its interface changes.

The screen displays the current origin when the ID is missing. Network/privacy-blocker errors show a Retry Google sign-in button. A fresh online Google sign-in is needed after an app reload; cached app files do not make Google authentication work offline.

### Authentication boundary

This is a public static POC. It receives identity through Google's hosted callback and checks the token's basic issuer, audience, nonce and expiry claims. It does **not independently verify its signature** or establish server-side authorization. A frontend gate is not a way to protect public source/assets against deliberate bypass. When a trusted backend is added, verify Google ID tokens there using Google's recommended implementation.

No tokens or profile data are logged, stored in browser storage, sent to our server, or written to a database. Google and GitHub still operate their own services according to their policies; “no database” refers to this application.

## Publish on GitHub Pages

1. Create your public repository named `terraform_generator`.
2. Extract the download and upload the **contents** of the `terraform_generator` folder to the repository root. `index.html`, `config.js`, `manifest.webmanifest`, `sw.js`, `src/` and `assets/` must sit at the root level, not inside another nested project folder.
3. Fill in the Google client ID in `config.js`.
4. In repository **Settings → Pages**, choose **Deploy from a branch**, select your branch (usually `main`) and **/(root)**, then save.
5. Open `https://YOUR_USERNAME.github.io/terraform_generator/` when GitHub finishes publishing.
6. Ensure that exact hostname's origin is authorized in Google Cloud, then sign in, choose a seed and press Generate.

All app asset URLs, the manifest and service-worker registration are relative, so the repository subdirectory is supported. `.nojekyll` is included. No npm install, build service, database or backend deployment is needed. The Node dev server and tests are for development only.

PWA installation depends on the browser. Use its install/Add to Home Screen command where available. The ordinary browser URL remains supported. We intentionally do not rotate the document or force an orientation API.




## v0.9.0 curated backdrop trial

Seed 1 loads the existing Ancient Woodland image (6,000 × 1,800) as the visual map. The same file is reused unchanged. `levels/1.v1.json` stores named scene placements in 10,000 × 3,000 world coordinates, with asset IDs, size, angle and orientation, opacity/transparency, lighting hints, and walkable surfaces for bridges, the start base, camp, and safe platform.

The matching `assets/landscapes/walkability-01.png` is also 6,000 × 1,800 and maps to the full backdrop. Its alpha marks broad lower-bank meadows and clearings. Toggle **Hide walkability / Show walkability** in the viewer to inspect the translucent brown layer. This is the first authored pass: it is spatial artwork metadata for a future game, not a runtime collision or player-movement implementation.

Seeds 2–10 are intentionally reserved and show an empty level screen. Procedural generation is retained for seed 11 and above. Seed 8827 remains its registered JSON lake landscape. The existing backdrop is fetched on demand, not included in the install-time precache; its compact walkability PNG and small scene JSON are cached on first use.


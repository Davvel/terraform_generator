# terraform_generator v0.5.0 — connected scenery palette

A static landscape PWA proof of concept for GitHub Pages. Google sign-in is required for each visit; the app adds no login database or usage tracking. Generate and explore a deterministic 10,000 × 3,000 world. Pan in four directions, double-tap/double-click toward a point, pinch/scroll or use +/−, and switch between day and night.

## What changed

The renderer now loads all 100 named assets from seven WebP sheets (about 4 MB) through `assets/palette/catalog.json`. The original-resolution source pack is separate and is not needed to publish this update.

Local biome recipes choose vegetation and forest density. Eight composition recipes create cabin yards, workshops, campsites, ruins, stone gardens, farmsteads, groves and marsh retreats. Dry approach trails connect suitable places to nearby paths. Worlds leave more open space instead of filling almost everything with a few canopy sprites.

Berry hosts use separate empty, green or ripe display states. Starting-circle bushes now sit outside spawn reservations; wild groves and orchard rows add resources elsewhere. Berry centres are checked for reachability and excluded from occupied building footprints and disconnected land.

Bridges sample named wooden, rope, log and stone artwork along the existing curved crossing. Safe platforms use the new closed-platform sprite. Footprints, bridge textures and fruit anchors are prototype approximations, not final collision meshes or animation frames.

This viewer is static. Growth, harvesting, traps, drone actions and NPCs are not implemented. Game-specific sprites and future states are available in the catalogue but are not all placed in every world. Suitable variety matters more than displaying all 100 together.

## Install this update

Extract `terraform_generator_v0.5.0_Update.zip`. Copy the **contents** of `terraform_generator/` over your existing repository root. Keep your existing `config.js`: it is deliberately omitted. Include the whole `assets/palette/` folder and `src/scenery.js`. Commit and push, wait for GitHub Pages, choose **Update now** if offered, then check the footer reads **v0.5.0**. Simulated sign-in fixtures are excluded from the ZIP.

Try 8827 (scripted lakes), 8 (riverlands), 3 (wetlands), 0 (highlands), 15 (orchards) and 4 (autumn valleys). The initial view favours a composed place near the centre of the map. Double-tap for closer inspection; Fit height returns to the overview.

## Seed and JSON behaviour

Registered seed 8827 uses its blueprint; unlisted seeds use procedural geography. The new scenery recipe changes visual output from older releases. A seed repeats within this engine/scenery version; it does not preserve an older release's exact appearance.

The macro blueprint format remains schema 1 (`tf-geography-3`). New documents can name `berry-palette-v1`; old `woodland-v1` documents remain accepted as macro layout inputs and render with the current palette. Custom per-object placement in JSON remains a future authoring extension: current blueprints control geography and safe positions, with scenery generated from `detailSeed`.

## Developer notes and verification

`src/scenery.js` owns named asset pools and composition recipes; `src/generator.js` owns seeded geography, placement constraints and connectivity; `src/renderer.js` reads atlas frames by ID. There are no image-generation calls in visitors' browsers. Keep catalogue IDs stable. Compact atlases use 384px cells and alpha-trimmed source rectangles; ordinary objects retain aspect ratio.

Run `npm test`; no npm dependencies are required. All 37 tests passed. Seeds 0–99 generated with no connectivity failures or repair fallbacks, and every successful world had at least 107 berry hosts. This sample does not prove all possible seeds or game balance. Chrome QA checked scripted lakes, riverlands, rocky highlands and orchards, source labels, night view, a phone-sized 844 × 390 layout, double-click inspection, vertical pan and PWA update activation. The phone-sized fixture is layout simulation, not a native touch-device test. Real Google authentication and physical-phone gestures need checks on your deployed site.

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



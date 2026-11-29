# v0.4.1 — closer inspection

Double-tap (touch/pen) or double-click (mouse) zooms in 1.6× toward the selected point. Maximum inspection zoom is twice the v0.4.0 limit. Dragging, pinching, cancelled gestures and long holds do not count as taps. Fit height and manual zoom/pan controls remain available. Native finger behaviour still needs a check on your phone. The new 100-element palette remains a separate pack pending integration.

# New in 0.4.1: hybrid seed lookup

A seed registered in `levels/index.json` uses its authored JSON blueprint. Otherwise it uses the system generator. Seed **8827** demonstrates a scripted scene; seeds 0, 1, 3, 4, 8 and 15 remain generated examples. The viewer badge and status show **Scripted JSON** or **System generated**.

Keep the `levels/` folder when copying this update. Your existing `config.js` remains excluded from the update package. The new 100-element art palette is separate and is not wired into this renderer yet. See `levels/README.md` for the initial format and how to add levels.

# terraform_generator 0.4.1

A browser-generated **10,000 × 3,000** landscape laboratory for GitHub Pages. This POC explores terrain generation; it does not implement the Harvest the Berries game yet.

## Update your existing repository

The update ZIP omits `config.js` deliberately. Copy the contents of its `terraform_generator` folder into your repository, replacing matching files while leaving your own `config.js` in place. Commit and push; do not rerun the repository-creation installer.

After GitHub Pages publishes, refresh. Choose **Update now** if prompted; this reloads the app and requires sign-in again. The footer should show **v0.4.1**. Release-tagged module and stylesheet URLs prevent an older offline cache from silently supplying an earlier camera/generator.

## Different geography from the seed

The old generator repeated a central river, two parallel roads and regular bridge spacing. This release plans geography and path networks anew.

| Example seed | Landscape family | Character |
| --- | --- | --- |
| 8 | Winding riverlands | Broad bends, bank-side woodland, irregular crossings |
| 1 | Sapphire lakes | Merging basins, sandy shores, small islands and camps |
| 3 | Reedwater wetlands | Overlapping channels, reeds and wooden crossings |
| 0 | Granite highlands | Rocky clearings, conifers, relief contours and a creek |
| 15 | Old orchard country | Cultivated plots, planted rows, farmsteads and ponds |
| 4 | Amberwood valleys | Autumn forest, water bends, low ridges and old ruins |

Compare them using **Try a landscape…** beside Generate. The selector supplies example seed numbers; it is not an independent setting that changes a seed's world. Other seeds choose a family and vary its coastline, paths, clearings, vegetation and landmarks. Seed magnitude does not determine family or safe count.

Same-seed reproducibility applies within generator version `tf-geography-3`. Layouts intentionally change from older versions. The safe-count random domain remains stable: seed 8827 still has two platforms.

## Rule-based planning

1. Normalize a 64-bit numeric seed; select its landscape family.
2. Build irregular water polygons, optional dry islands and a 25-pixel water mask.
3. Place twenty starting circles and the seed's safe platforms on dry ground with reserved approaches.
4. Connect starting clearings with a minimum spanning graph plus alternate links. Safe platforms get single dead-end graph connectors.
5. Route paths through a 50-pixel grid using land-preferring A*. Simplify/soften them and create explicit wooden crossings over wet spans.
6. Blend ecological zones in two dimensions. Place forests, shore reeds, rocky slopes, planted fields and small landmarks according to the family, keeping routes and approaches clear.
7. Flood-fill the 25-pixel navigation grid to verify starts, safe approaches and supplies. A deterministic fallback can remove trunk collisions and widen existing crossings; a failed validation reports an error.

This is procedural planning with explicit rules and graph search. No language model or image service runs during level generation. Relief is decorative: there is no height-based movement/cliff gameplay. Multiplayer, characters, match simulation and persistent statistics remain future work.

## Rendering and controls

One reusable 16-part raster atlas supplies trees, bushes, reeds and rocks. Water, contours, fields, paths, bridges and small structures are Canvas vectors. No full-scene image is downloaded for a new seed. Cached square chunks overlap at their edges; merging water polygons share a combined fill. Adaptive detail keeps the chunk cache within an approximately 64 MiB pixel budget, excluding the visible canvas and atlas.

- Drag/swipe in any direction. Arrow keys or WASD pan when the canvas is focused.
- Pinch, wheel or + / − zoom around both axes.
- **Fit height** shows all 3,000 vertical pixels; zoom in or choose **Detail view** to pan vertically again. Some width always stays offscreen.
- The horizontal slider and four pan buttons provide another way to move.
- Day/Night changes the rendering, not the world layout. Bridge lights add a warm glow.
- The footer shows the running version and visible Y range.
- Mobile portrait pauses interaction/painting; landscape resumes the view. Very wide screens constrain the map surface to preserve full-height overview without showing the entire width.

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


## Development and verification

No npm dependencies are required. With recent Node.js, use `npm test` and `npm run dev`. Do not open the HTML directly from disk; ES module workers need HTTP(S).

The suite covers seed reproducibility, both camera axes, connectivity, closed safe interiors, six-family diversity, water/road differences, single-branch safe connectors, water winding and release asset paths. A separate run generated seeds 0–99 across all six families with zero validation failures and no repair fallback. This sample does not prove all seeds or gameplay balance.

Chrome QA compared all six families, merged shorelines, overview, night view, vertical panning and PWA update activation. A development-only 844 × 390 mobile fixture checked the picker, pan and portrait pause/resume. Test fixtures and simulated identity responses are excluded from the update ZIP. Actual Google sign-in and physical-device gestures still need checks on your own deployed site.

The app retains only the current name and expiry in memory. It has no login database, saved profiles or usage analytics. See the authentication boundary above for the limits of a static identity gate.

Main modules: `generator.js` (pure numeric world/validation), `worker.js` (background generation), `renderer.js` (atlas/vector chunks), `camera.js` (bounded pan/zoom), `app.js` (controls/identity/orientation/updates), and `auth.js` (Google callback handling). `sw.js` caches the app shell; `config.js` is your existing public Google Client ID. See `ASSET_NOTES.md` for the reusable artwork brief.

Hybrid lookup verification: all 25 tests pass. Chrome checked scripted seed 8827, unlisted seed 1 using System generated, repeat selection back to 8827, and source labels. The new art pack remains separate.

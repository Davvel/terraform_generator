# terraform_generator

A static, installable landscape-viewer POC for **GitHub Pages**. This is an experiment to learn from, not the Harvest the Berries game.

## What is included

- Google Identity Services sign-in before accessing the viewer.
- No database, analytics, login history or saved account profiles. The current name and expiry stay in JavaScript memory only; refreshing/signing out ends that app session.
- Seeded **10,000 × 3,000 world-pixel** landscapes, generated in a browser worker.
- One reusable 16-part transparent raster atlas, vector terrain/paths/water/platforms, and an memory-bounded 2D chunk rendering cache (64 MiB pixel budget). No separate scene image per seed.
- All twenty potential starting circles, closed safe-platform markers, rivers, bridges, berry vegetation, decorative landmarks and ammunition piles. These are scenery/data only: no characters, NPCs, gameplay timers or networking.
- Validation of connected starting locations, safe-platform approaches and supplies with the initial bridges intact. This POC uses a connected two-bank strip, not the full semantic generator described in The Landscape Engine.
- Dragging in all directions, pinch/wheel/button zoom, keyboard controls and a horizontal-position slider plus vertical pan buttons.
- Fit height shows the entire 3,000-pixel height. Zoom-out cannot reveal the full world width. Very wide windows constrain the map surface to 8:3 to preserve both requirements.
- Portrait phones/tablets display a blocking “Turn your phone to landscape” overlay. The scene is never rotated; interaction and painting resume after turning back. It does not force OS orientation or require fullscreen.
- Day/Night visual toggle; it does not change the seed's layout.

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

## Explore

- **Drag/swipe in any direction** to pan horizontally, vertically or diagonally. New landscapes start zoomed in to a useful detail view, so vertical panning is immediately available.
- **Pinch**, use the mouse wheel, or press **+ / −** to zoom. Zoom follows the pointer or pinch centre on both axes; use Fit height to inspect the full vertical extent. At Fit height the entire map height is visible, so vertical movement is clamped until you zoom in again.
- **Fit height** returns to the most zoomed-out view; some width always remains off-screen.
- Use the horizontal slider or left/right pan buttons to reach either end. Up/down buttons move vertically while zoomed in.
- With the canvas focused: **Arrow keys**, **W / A / S / D**, **+ / −**, **0** (fit), **Home / End**.
- Seed `8827` has **two safe platforms** in generator version `tf-field-2`. Changing Day/Night or zoom never changes the layout. The number of platforms is not derived from seed magnitude.

The circles stay closed in this POC; there is no final-ten-second gameplay. The safe count is shown after generation. A later level-selection screen can display metadata before generation using `describeLevel(seed)`.

## Local development and checks

Requires a recent Node.js with ES modules and `node:test`. No installed npm packages are needed.

```sh
npm test
npm run dev
```

Open `http://localhost:5173`. The renderer uses an ES module worker, so opening index.html directly from disk will not work reliably. Use a real authorized Google client ID to test actual sign-in.

Tests cover seed reproducibility, a navigation corpus, actor clearance at platform approaches, inventory-pile metadata, camera bounds/anchors, authentication claim handling and relative PWA paths. They do not prove balance, every possible seed, or real Google account authorization.

## Updating a deployed PWA

After changing cached app files, bump `VERSION` at the top of `sw.js`. The new worker waits until old app tabs are closed, avoiding a forced reload mid-view. Close all installed/browser windows for this PWA and reopen. The configuration file and page navigation use network-first fetching; static asset versions use app caching. Caches are scoped by project path so another project on the same GitHub Pages hostname is not deleted.

## Structure

- `src/generator.js` — deterministic numeric blueprint and validation, without DOM dependencies.
- `src/worker.js` — generation worker messages.
- `src/renderer.js` — raster atlas and vector chunk renderer.
- `src/camera.js` — bounded horizontal camera and zoom.
- `src/auth.js` — Google callback parsing, nonce and library loading.
- `src/app.js` — sign-in flow, controls, pause overlay and status.
- `config.js` — public client ID only.
- `assets/` — local reusable artwork and icons.
- `tests/` — meaningful Node checks.

World coordinates are independent of CSS/device pixels. Browser graphics are separated from generation so the latter can later be run by a match authority. This does not implement multiplayer or the full game simulation yet.

## Art and sources

`woodland-atlas.png` is one AI-generated transparent 4 × 4 sprite atlas created for this POC. It is reused by drawing source frames; it is not a screenshot of a whole pre-made level. Other terrain details and icon shapes are code-native. The artwork is an experimental starting library, not an assertion of unique or exclusive rights. See `ASSET_NOTES.md` for the reusable generation brief.

Official implementation references:

- https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
- https://developers.google.com/identity/gsi/web/guides/display-button
- https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
- https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/register

## Current verification limits

Real Google sign-in must be checked on your authorized deployed origin with your own client ID. No client ID or Google account access was supplied with this POC. A separate development-only simulated callback may be used for UI testing; it is excluded from the distributable and never enables anonymous access in the shipped app.

## Changes in 0.2.0

- World height increased to 3,000 pixels, with seeded scenery throughout the larger area.
- Four-direction and diagonal dragging; up/down buttons; two-axis pinch-centre and wheel zoom; arrow keys and WASD.
- Detail view on generation; Fit height centres the full vertical extent. Width remains partially offscreen.
- Renderer uses square chunks with opaque overlap gutters, common world-space geometry and conservative object bounds. This replaces the narrow full-height strips that exposed seams.
- Detail resolution adapts to zoom; an LRU pixel budget bounds the canvas cache at approximately 64 MiB (excluding the visible canvas and artwork).
- Generator version is now `tf-field-2`. Layouts change with this version; the safe-count domain remains stable, including two platforms for seed 8827.
- Service-worker cache bumped to 0.2.0.

## Updating your existing repository

Extract this ZIP and copy the **contents** of its `terraform_generator` folder into your existing repository folder. **Keep your own `config.js`** if it already contains your Google Client ID. There is no need to rerun the initial repository-creation script. Commit and push the updated files using GitHub Desktop. Once GitHub Pages finishes, close all open tabs/installed windows for this PWA and reopen so the waiting service worker can activate.

## Verification for this release

All 16 Node tests pass, including both camera axes and seeded upper/lower scenery. Chrome QA checked horizontal/vertical buttons, fractional zoom in day/night, full-height overview, and an 844 × 390 mobile fixture with portrait pause/resume. No visible section grid was seen in those checks. The overlap diagnostic showed only isolated rasterization differences, rather than full edge lines. Browser QA uses a separate development-only fixture excluded from the ZIP. Real Google sign-in and physical mobile pinch behavior still require checks on your own deployed site.

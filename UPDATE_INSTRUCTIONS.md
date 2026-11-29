# Terraform Generator 0.2.0 update

1. Extract this update ZIP.
2. Open its `terraform_generator` folder and copy all contents into your existing local GitHub repository folder, replacing matching files. Copy the contents, not an extra nested folder.
3. Your existing `config.js` is deliberately omitted from this update. Leave it in your repository so your Google Client ID stays in place.
4. In GitHub Desktop, commit as `Expand landscape to 10000x3000 and remove render seams`, then Push origin.
5. Wait for GitHub Pages to finish deploying. Close all tabs/installed windows of this PWA and reopen it so the new service worker can activate. The sign-in screen will show POC 0.2.0.

This is an update for an existing repository; do not rerun the repository-creation script.

The world now measures 10,000 × 3,000. Drag in any direction, use arrow keys/WASD or the pan buttons. The map starts in detail view. Fit height shows all 3,000 pixels vertically; zoom in again to pan up/down. The full width remains offscreen.

This engine version changes the generated layouts for a seed because the world has become taller. Each seed still repeats consistently within version 0.2.0; safe counts remain stable (8827 still has two).

Checks: 16 automated tests; Chrome visual and control QA; simulated landscape-phone and portrait-pause checks. Physical-device gestures and your actual Google sign-in still need verification on your deployed site.

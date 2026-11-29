# Update to v0.9.0

1. Extract this ZIP and copy everything inside `terraform_generator/` into your repository root.
2. Keep your existing `config.js` and Google Client ID.
3. Commit and push, then wait for GitHub Pages to publish.
4. Open the site and choose **Update now** if offered. Verify v0.9.0 in the footer.
5. Generate seed 1 to preview the existing Ancient Woodland backdrop with its scene-object layer and walkability overlay. Seeds 2–10 display as reserved empty levels; seed 11 and above use the existing procedural generator. Seed 8827 remains its authored JSON lake level.

The backdrop file is reused unchanged. `levels/1.v1.json` stores labeled placement coordinates and display metadata; `assets/landscapes/walkability-01.png` is the 6,000 × 1,800 alpha mask. The viewer shows the mask with **Hide walkability / Show walkability**. This package defines future walkable object surfaces in JSON, but does not add player movement or collision enforcement.

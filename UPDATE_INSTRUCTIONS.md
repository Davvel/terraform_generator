# Update Terraform to v0.16.0

1. Copy the contents of the ZIP's `terraform_generator/` directory into your existing repository. Keep your deployment's `config.js`.
2. Remove the old `assets/landscapes/`, `assets/palette/`, `levels/` and `previews/` directories from the deployed repository. Unzipping over an existing directory leaves orphaned files in place. The update ZIP already excludes these directories and its app and service worker have no dependency on them.
3. Commit and publish through your existing GitHub Pages setup. If offered, choose **Update now** to activate the new service worker. Check the footer for **v0.16.0**.
4. Sign in, open **100-tile catalogue** and select an asset to zoom to it. Try any numerical seed with **Seeded tile board**. The gallery and the board share a single runtime atlas.

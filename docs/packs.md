# Local season packs

Packs in `packs/` are local templates, not registry packages. Copy `packs/default/season` into the application's `seasons/default`, then copy one seasonal pack to `seasons/<id>`. A seasonal manifest extends `default`; keep the logical names and provide license/credit files with any artwork.

Included original packs: `default`, `christmas`, `halloween`, `new-year`, and `valentines`. Artwork is simple project-created SVG; no third-party images, fonts, or logos are bundled. These packs are not auto-discovered and no `seasonkit add` command is implemented.

Before use, run `node scripts/validate-packs.mjs` and the application's season validator. Optimize image dimensions and check token contrast for the target product; this repository does not run an automated WCAG contrast check.
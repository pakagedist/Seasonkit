# Agent guide

1. Read `spec/SPEC.md` and the target package README before editing a season tree.
2. Keep the same logical keys across seasons; only the physical file extension may vary.
3. Use lowercase IDs and keys; do not add `..`, absolute paths, symlink escapes, or executable pack code.
4. Run `seasonkit validate` (JS) or `php vendor/bin/seasonkit validate` (PHP), then `npm test` in the Seasonkit source checkout.
5. For `E_ASSET_NOT_FOUND`, add the key to `default` or correct the alias; for `E_SEASON_NOT_FOUND`, correct `APP_SEASON` or the inheritance link; for `E_PATH_ESCAPE`, remove the unsafe path/link.
6. State which framework builds were actually run. Do not claim Next/Turbopack, React rendering, Laravel Testbench, Symfony, or WordPress verification from the current checks.

Prompt template: Add a season `<id>` by creating its `season.json`, reusing the default logical asset keys, adding only licensed resources, and running the project validator. Do not alter unrelated seasons.
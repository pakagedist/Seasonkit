# seasonkit/laravel

Laravel 12–13 integration for Seasonkit v1. Requires PHP 8.2+ and the core package; registry publication and an Orchestra Testbench integration run are still pending.

After installing, copy the configuration with `php artisan vendor:publish --tag=seasonkit-config`, put manifests in `resources/seasons`, and set `APP_SEASON`. Use `season()`, `season_asset('images/logo')`, `season_style()`, `@seasonStyles`, `@ifSeason('christmas') … @endifSeason`, and `<x-season-image name="images/logo" alt="…" />`.

Artisan commands: `season:list`, `season:use`, `season:make`, `season:validate`, and `season:publish`. Asset URLs receive a per-instance content hash. No persistent compiled manifest cache, Octane test, email embedding, or `Season::fake/travelTo` helpers are implemented yet.
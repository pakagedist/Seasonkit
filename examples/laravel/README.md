# Laravel season example

This is a resource/view starter to copy into a Laravel 12 or 13 application; it is not a complete Laravel skeleton and was not run with Orchestra Testbench.

1. Install the unpublished `seasonkit/core` and `seasonkit/laravel` packages from a local Composer path repository or after registry release.
2. Copy `resources/seasons` into your Laravel application's `resources/seasons` directory.
3. Set `APP_SEASON=christmas`; publish the selected tree with `php artisan season:publish`.
4. Copy `resources/views/welcome.blade.php` into an app view and use `@seasonStyles`, `season_asset()`, or `<x-season-image>`.

Expected build/runtime behavior: PHP selects by `APP_SEASON` at manager construction; the resource view references only URLs under `/seasons`. Configure `SEASONKIT_PUBLIC_URL` if the deployment uses another public base path.
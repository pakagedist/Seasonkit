# Seasonkit

Seasonkit selects a seasonal asset tree using `APP_SEASON`. JavaScript resolves files when the bundler runs; PHP resolves them per application manager instance. Missing seasonal assets fall back through `extends` to `default`.

> Registry packages have not been published from this checkout. Install commands below describe the intended post-release workflow; use the local workspaces and package paths while developing here.

## JavaScript: Vite

```sh
npm install @seasonkit/core @seasonkit/vite
```

```js
// vite.config.js
import seasonkit from '@seasonkit/vite';

export default {plugins: [seasonkit({dir: 'seasons'})]};
```

```js
import logo from 'season:images/logo';
import 'season:tokens.css';
import season from 'virtual:season';
```

Set `APP_SEASON=christmas`, then restart the dev server or rebuild. Webpack users can use `@seasonkit/webpack`; React components are in `@seasonkit/react`.

## PHP and Laravel

```sh
composer require seasonkit/core
```

```php
use Seasonkit\SeasonManager;

$seasons = SeasonManager::fromDirectory(__DIR__ . '/seasons', $_ENV);
$logo = $seasons->path('images/logo');
$active = $seasons->active();
```

For Laravel, install `seasonkit/laravel`, set the same `APP_SEASON`, then use `season_asset('images/logo')`, `@seasonStyles`, and `@ifSeason('christmas') … @endifSeason` in Blade. Configuration can be published with `php artisan vendor:publish --tag=seasonkit-config`.

## Season tree

```text
seasons/
├── default/
│   ├── season.json
│   ├── tokens.css
│   └── images/logo.svg
└── christmas/
    ├── season.json
    └── images/logo.webp
```

`default/season.json` is required. Seasonal manifests usually set `"extends":"default"`; logical keys are lowercase paths without extensions. See [the v1 contract](spec/SPEC.md), [the quick start](docs/quick-start.md), and the [documentation index](docs/README.md).

## Commands

- JavaScript: `seasonkit list`, `seasonkit validate`, `seasonkit resolve --json`, `seasonkit scaffold winter`, and `seasonkit use winter --yes`.
- PHP: `php vendor/bin/seasonkit list`, `validate`, `resolve`, `scaffold winter`, and `use winter --yes`.
- Laravel adds `season:list`, `season:validate`, `season:make`, `season:use`, and `season:publish`.

## Compatibility and status

| Component | Status |
| --- | --- |
| JS core and CLI | Tested on Node 24; dependency-free |
| Vite plugin | Hook tests pass; real two-season production build verified in `examples/react-demo` (CI) |
| webpack plugin | Alias-hook tests pass; real webpack build not verified |
| React bindings | Rendered and asserted in `examples/react-demo` (CI); SSR/Next integration not verified |
| PHP core | Conformance-tested on PHP 8.5; PHP 8.2–8.4 matrix is CI-only |
| Laravel 12–13 | Provider, commands, and helpers are implemented; Testbench integration not verified |
| Next.js, Astro, Node SSR, Tailwind, Storybook | Guidance only; not verified |
| Symfony and WordPress | Not implemented; deferred beyond this MVP |

This checkout has not published packages. Name availability, registry provenance, dependency audits, and release credentials have not been verified. See [English docs](docs/frameworks.md) or [documentación en español](README.es.md).

For measured local archive sizes and resolver timings, see [honest numbers](docs/HONEST-NUMBERS.md).
See [implementation status](docs/implementation-status.md) for phase completion and verified limitations.
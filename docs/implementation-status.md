# Implementation status

The requested A–F package work is implemented to the limits below. A green local conformance suite does not imply that every framework adapter or release path was exercised.

| Plan | Delivered in this checkout | Remaining / not verified |
| --- | --- | --- |
| A — shared contract | English/Spanish spec, schemas applied by the reference runner, 18 fixtures, Node and PHP conformance suites | WCAG checks, file-size policy, and a real JSON Schema validator library are intentionally not included |
| B — JavaScript core and tooling | ESM/CJS core, CLI, Vite HTML/asset plugin, webpack aliases/virtual modules, strict-build/dev-warning behavior, generated key types | No real Vite/webpack build, browser dev server, bundler hash comparison, TypeScript compiler, ESLint, publint, or native filesystem abstraction test |
| C — React and JS framework guides | React provider/hook/image/picture/conditional API, bilingual framework guidance, Node example | React rendering and two-season Vite/Next/Astro/Storybook examples are not run; Tailwind and Turbopack remain guidance only |
| D — PHP core | PHP 8.2+ manager, shared resolver, injected `Clock`, URL content hash, CLI and per-instance caching | No persistent compiled-manifest/PSR-16 cache, filesystem/cache/URL interfaces, PHPStan, Composer audit, or Windows run |
| E — Laravel | Autodiscovery metadata, config, scoped manager, Blade helpers/component, Artisan commands, resource/view starter | No Orchestra Testbench, full Laravel app, Vite build, Octane/queue, email CID/data, or Laravel test fakes; Symfony/WordPress are phase-later adapters |
| F — packs, docs and release prep | Five original local packs with licenses/credits, bilingual docs, CI, package dry-runs, link/pack validators, measured sizes and timings | No pack installer/registry discovery, npm or Packagist release, provenance/2FA, split mirrors, dependency/secret audit, package-name availability check, or configured private security contact |

## Verified locally

- 18 shared fixtures pass in the reference runner and both cores; JS suite and symlink rejection tests pass.
- Composer metadata validates for core and Laravel; all PHP source files pass `php -l`.
- Five pack trees validate, the Node example resolves the Christmas tree, and Markdown local links pass.
- `npm pack --dry-run` and small-fixture timings are recorded in [HONEST-NUMBERS.md](HONEST-NUMBERS.md).

The missing integrations require external framework dependencies; registry publication and provenance require project ownership, repository remotes, and credentials that are not configured in this checkout.
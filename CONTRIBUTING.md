# Contributing

- Read `spec/SPEC.md`; keep JavaScript and PHP behavior aligned.
- Add a deterministic fixture when changing shared resolution behavior and update both language test suites.
- Run `npm test`, `composer validate --strict --no-check-publish` in both PHP package directories, and `node scripts/validate-packs.mjs`.
- Run `npm run check:spec-versions` whenever changing package metadata.
- Do not add runtime dependencies, network calls, telemetry, executable pack content, or unverified framework claims without an explicit design decision.
- Keep package and specification versions aligned; incompatible behavior requires a new specification version.

The repository is not yet hosted and package publishing is not configured. Contributions should include a clear test result and list any framework integration that could not be exercised.

## Release checklist

Publication is not automated yet; when it is configured, every release must pass:

- `npm run release:check` (spec + JS + PHP tests, react-demo example tests, pack validation, `npm pack --dry-run`).
- `publint` against each package in `packages/js/*` with zero errors and no unexplained warnings.
- `composer validate --strict --no-check-publish` in `packages/php/core` and `packages/php/laravel`.
- Version bump kept in sync across `packages/*/package.json` (JS), `packages/php/*/composer.json` (PHP), and `spec/SPEC.md` (spec version), verified with `node scripts/check-spec-versions.mjs`.
- `CHANGELOG.md` entry and provenance/2FA on the npm and Packagist side once credentials exist.
# Contributing

- Read `spec/SPEC.md`; keep JavaScript and PHP behavior aligned.
- Add a deterministic fixture when changing shared resolution behavior and update both language test suites.
- Run `npm test`, `composer validate --strict --no-check-publish` in both PHP package directories, and `node scripts/validate-packs.mjs`.
- Run `npm run check:spec-versions` whenever changing package metadata.
- Do not add runtime dependencies, network calls, telemetry, executable pack content, or unverified framework claims without an explicit design decision.
- Keep package and specification versions aligned; incompatible behavior requires a new specification version.

The repository is not yet hosted and package publishing is not configured. Contributions should include a clear test result and list any framework integration that could not be exercised.
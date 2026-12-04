# Conformance tests

The fixtures under `fixtures/` are the shared input contract for every implementation. Each case contains:

- `tree/seasons/`: an isolated sample season tree.
- `env.json`: environment values and, optionally, an explicit adapter season.
- `expected.json`: either the normalized success object or `{ "error": "E_..." }` for a rejected input.

Run the dependency-free reference runner with Node.js 20 or newer:

```sh
node spec/reference.mjs --check
node spec/reference.mjs spec/fixtures/simple
```

Implementations must run every fixture, compare successful normalized output byte-for-byte after JSON key normalization, and compare the stable error code for rejected fixtures. Paths in fixtures and results are `/`-separated and relative to `tree/seasons`; machine-specific absolute paths must never appear. The reference runner is the executable behavior for v1; the prose and JSON Schemas describe the same contract.

When adding a fixture, include a case name describing one behavior, ensure its expected result is deterministic, and update this document's coverage list.

Current coverage: selection precedence, default fallback, inheritance, extension changes, aliases, auto scheduling across New Year and leap day, invalid IANA timezones, priority/range tie-breaking, invalid identifiers and filenames, path traversal, missing required assets and parents, unknown seasons in strict and warning modes, and inheritance cycles.
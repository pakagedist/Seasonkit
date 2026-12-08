# Measured package size and resolver latency

Run `npm run measure` from the repository root to reproduce these local measurements. Values below were collected on 2026-12-07 with Node 24.22.2 and PHP 8.5.0.

## npm archive sizes

`npm pack --dry-run --json` reports the packed tarball size; no tarballs were written.

| Package | Packed | Unpacked | Files |
| --- | ---: | ---: | ---: |
| `@seasonkit/core` | 6,943 B | 23,818 B | 8 |
| `@seasonkit/cli` | 3,090 B | 7,217 B | 4 |
| `@seasonkit/vite` | 3,578 B | 8,737 B | 5 |
| `@seasonkit/webpack` | 3,008 B | 7,382 B | 6 |
| `@seasonkit/react` | 2,171 B | 4,641 B | 5 |

The five local `packs/*/season` trees contain 3,413 raw bytes across 16 files. This excludes their README, licenses, and credits.

## Core resolve timing

| Runtime | Median per call |
| --- | ---: |
| JavaScript core | 606.23 µs |
| PHP core | 194.56 µs |

Method: 500 calls per sample against `examples/node/seasons`, five JavaScript samples and five separate PHP CLI samples; process startup is excluded. This is a tiny local fixture, not a production workload, and does not measure a real bundler build, Laravel request, persistent cache, or cold network/package install. Host hardware was not pinned, so treat timings as illustrative rather than an SLA.

Registry publication, Composer archive sizes, a real webpack build, and Laravel Testbench have not been verified. Vite production builds and React rendering are exercised by `examples/react-demo` (CI).
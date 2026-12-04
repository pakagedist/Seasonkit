# Seasonkit specification v1

Status: draft for the first implementation. The `spec` value in every manifest and normalized result is the string `1`.

## Purpose

An application stores interchangeable assets in one directory per season. Stable logical keys select the physical file for the active season, with inheritance and fallback to `default`. JavaScript integrations resolve at build time; PHP integrations resolve at request time. Both must produce the same normalized result for the same input tree and environment.

## Directory layout

```text
seasons/
├── default/
│   ├── season.json
│   ├── tokens.css
│   ├── theme.css              # optional
│   ├── images/logo.svg
│   └── fonts/                 # optional
└── christmas/
    ├── season.json
    ├── tokens.css             # optional override
    └── images/logo.webp
```

`default/season.json` is mandatory. A season directory is identified by its name; every manifest `id` must match that directory. The reserved identifier `default` is valid only for the base season. Other identifiers match `^[a-z0-9][a-z0-9-]{0,63}$`.

## Manifest

`season.json` is UTF-8 JSON with these fields:

- `spec`: required string, currently `"1"`.
- `id`: required season identifier matching its directory.
- `name`: optional string or map of locale to string.
- `description`, `version`: optional strings.
- `extends`: optional identifier of one parent season. The chain must be acyclic and end at `default`; `default` cannot extend another season.
- `schedule`: optional `{ "start": "MM-DD", "end": "MM-DD", "priority": 0 }`. Start/end are valid calendar dates. Ranges include both endpoints and may cross New Year.
- `meta`: optional object of simple JSON scalar values to expose to adapters.
- `assets`: optional map from a logical key to another logical key. Aliases are applied only in the season containing the alias and are resolved with the normal extension rules.
- `requiredAssets`: permitted only in `default`; an array of logical keys that must resolve to files in `default`.

Unknown manifest fields are invalid in v1. A schema check does not replace semantic checks such as directory/id equality, date validity, or cycle detection.

## Asset keys and safe paths

A logical key is a relative path without an extension, using `/` separators and lowercase segments matching `[a-z0-9][a-z0-9-]*` (for example `images/logo`). An alias target follows the same rule. Keys cannot be absolute, contain `.` or `..` segments, or escape the season root. Physical files are regular files beneath that root; symlinks whose resolved target leaves the root are rejected with `E_PATH_ESCAPE`.

When a key has no explicit extension, try extensions in this order: `svg`, `webp`, `avif`, `png`, `jpg`, `jpeg`, `gif`, `ico`, `woff2`, `woff`, `css`, `json`. Implementations may expose an explicit extension-priority option, but the default order is fixed. Extension matching is case-sensitive. Unknown extensions are validation warnings, not candidates for resolution.

The logical asset keys emitted by `resolve` are the keys discoverable from `default`, excluding `season.json`, `tokens.css`, and `theme.css`. A required key must exist in `default`. A seasonal override may use a different physical extension from the default.

## Selection and inheritance

Selection precedence is: an adapter's explicit season, `APP_SEASON`, then `default`. A value is an id, `default`, or `auto`. Invalid identifiers fail with `E_INVALID_ID`.

For `auto`, use `APP_SEASON_DATE=YYYY-MM-DD` when provided; otherwise use the current date in `APP_SEASON_TZ` (IANA timezone) or the process-local timezone. Among matching schedules, choose highest `priority`, then shortest inclusive calendar range, then lexicographically smallest id. If none match, select `default`.

The resolution chain is `[active, parent, ..., default]`. Missing parents, invalid manifests, and cycles fail with stable error codes. For an unknown selected season, strict mode fails with `E_SEASON_NOT_FOUND`; `APP_SEASON_STRICT=0` allows a warning and fallback to `default`. Production builds and CI should use strict mode by default. Warnings go to stderr and do not alter the normalized JSON result.

## Resolving assets and styles

For each logical key from `default`, visit the resolution chain from active to `default`. In each season, apply that season's alias for the key, then try the configured extension order. Return the first existing regular file. If no file exists, fail with `E_ASSET_NOT_FOUND` and list the relative paths tried.

Styles are returned in cascade order: `tokens.css` from `default`, then each parent, then active; repeat the same order for `theme.css` files that exist. Do not parse CSS. The resolved list contains only existing paths.

## Normalized output

Success output is UTF-8 JSON with a final newline and these fields in this order: `spec`, `active`, `chain`, `assets`, `styles`, `meta`. `chain` is active-first; asset keys are lexicographically sorted; `assets` and `styles` contain `/`-separated paths relative to the configured seasons directory. `meta` is the active manifest's `meta` or `{}`. Object keys within `meta` are sorted when serialized. No absolute paths, timestamps, or machine-specific values appear.

```json
{
  "spec": "1",
  "active": "christmas",
  "chain": ["christmas", "default"],
  "assets": {"images/logo": "christmas/images/logo.webp"},
  "styles": ["default/tokens.css", "christmas/tokens.css"],
  "meta": {"themeColor": "#b00020"}
}
```

## Error codes

Implementations expose a stable code and an actionable message for: `E_INVALID_ID`, `E_SEASON_NOT_FOUND`, `E_MANIFEST_INVALID`, `E_EXTENDS_CYCLE`, `E_ASSET_NOT_FOUND`, `E_REQUIRED_ASSET_MISSING`, `E_PATH_ESCAPE`, and `E_SPEC_VERSION`. Messages identify the offending season/key/path and how to fix it; `E_ASSET_NOT_FOUND` includes attempted relative paths. Do not expose absolute machine paths in normalized output.

## Validation

`validate` checks JSON/schema validity, identifiers and directory names, manifest/directory id agreement, spec version, inheritance and cycles, required default assets, path containment, unknown extensions, and non-normalized names. Files present only in non-default seasons are warnings. Configurable file-size limits and optional WCAG token contrast checks are extensions, not required for v1.

Validation exits non-zero for errors. Warnings do not fail validation unless a caller opts into warnings-as-errors.
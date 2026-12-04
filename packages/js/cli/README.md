# @seasonkit/cli

Command-line interface for Seasonkit v1. The package is not yet published; install it from the workspace for development.

Commands: `seasonkit list`, `use <id> [--yes]`, `scaffold <id>`, `validate [--warnings-as-errors]`, `doctor`, `types [output.d.ts]`, and `resolve [--json]`. Use `--dir` to select the seasons root. `use` requires `--yes` and changes only `APP_SEASON` in `.env`.

The CLI delegates validation and resolution to `@seasonkit/core`; diagnostics and exit codes are stable. See the root README for examples.
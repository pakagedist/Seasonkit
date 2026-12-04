# Accessibility and resource quality

`SeasonImage` and `<x-season-image>` require an `alt` string in their type/component API; use an empty string only for decorative images. Prefer CSS tokens for color changes and check contrast for every season/theme combination. Seasonkit does not parse CSS or currently enforce WCAG contrast, image dimensions, or payload budgets.

Provide meaningful metadata and a useful fallback logo in `default`. Keep SVGs local and review their content before publishing. Avoid user-controlled IDs and never place executable scripts in a season tree.
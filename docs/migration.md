# Migration from hand-written season switches

1. Move the current/default resources into `seasons/default` without changing their contents.
2. Add `season.json` with `spec: "1"`, `id: "default"`, and only genuinely required logical keys.
3. Replace seasonal path conditionals with stable keys such as `images/logo`; retain one physical asset for each key in default.
4. Add one seasonal directory at a time with `extends: "default"`; use `seasonkit scaffold` to copy the starter tree.
5. For PHP, replace request-specific branches with `SeasonManager::path()` or Laravel `season_asset()`. For JS, configure the bundler plugin and import `season:<key>`.
6. Run validation in strict mode and compare the old/new asset selection before removing old branches.

The JS build chooses a single season per build; it is not a drop-in replacement for a runtime theme switcher that must vary per end user.
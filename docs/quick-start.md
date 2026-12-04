# Quick start

## 1. Create the default season

Add `seasons/default/season.json`:

```json
{"spec":"1","id":"default","requiredAssets":["images/logo"]}
```

Add `seasons/default/images/logo.svg` and optionally `tokens.css` / `theme.css`.

## 2. Add a seasonal override

Add `seasons/christmas/season.json`:

```json
{"spec":"1","id":"christmas","extends":"default"}
```

Put `images/logo.webp` in that directory. The logical name stays `images/logo` despite the changed physical extension.

## 3. Resolve it

For Vite, install `@seasonkit/vite` and import `season:images/logo`. For PHP, use `SeasonManager::fromDirectory($dir, $_ENV)->path('images/logo')`. Set `APP_SEASON=christmas`; JavaScript requires a rebuild, while PHP resolves when a manager is created.

## 4. Validate before shipping

Run `seasonkit validate` or `php vendor/bin/seasonkit validate`, then run `npm test` from this repository to execute the shared fixtures against the reference runner and PHP core.

All package releases and real-framework build verification remain pending.
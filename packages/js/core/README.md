# @seasonkit/core

Dependency-free ESM/CommonJS resolver for Seasonkit v1. The package is not yet published; the source workspace is `packages/js/core`.

```js
import {resolve, SeasonError} from '@seasonkit/core';

try {
  const result = resolve('seasons', {env: process.env});
  console.log(result.assets['images/logo']);
} catch (error) {
  if (error instanceof SeasonError) console.error(error.code, error.message);
  else throw error;
}
```

Exports: `loadSeasons`, `pickSeason`, `createContext`, `resolveAsset`, `buildStyles`, `resolve`, `validate`, `listSeasons`, and `SeasonError`. See the root README and `spec/SPEC.md` for the shared contract.
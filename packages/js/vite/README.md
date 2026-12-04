# @seasonkit/vite

Vite plugin for Seasonkit v1. It resolves `season:<key>`, exposes `virtual:season`, imports seasonal styles, and transforms `%SEASON:<key>%` and `themeColor` in `index.html`.

```js
import seasonkit from '@seasonkit/vite';

export default {plugins: [seasonkit({dir: 'seasons'})]};
```

Use `onMissingSeason: 'warn' | 'error'`; the default is warning/fallback in dev and strict failure in build. `APP_SEASON=auto` is fixed at build time. This package has resolver-hook tests but no real Vite build test yet, and has not been published.
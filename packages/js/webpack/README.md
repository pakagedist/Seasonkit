# @seasonkit/webpack

Webpack 5 plugin for Seasonkit v1. It adds exact aliases for `season:<key>`, generates the `virtual:season` module and style bridge files, and removes those temporary bridges when the compiler shuts down.

```js
const SeasonkitWebpackPlugin = require('@seasonkit/webpack');

module.exports = {plugins: [new SeasonkitWebpackPlugin({dir: 'seasons'})]};
```

Resolver alias tests pass; no actual webpack or Next.js build has been verified. Turbopack is not supported. The package is unpublished.
# Node core example

From the repository root, run `npm ci --ignore-scripts --omit=peer` once and then `APP_SEASON=christmas node examples/node/resolve.mjs`. It resolves the local season tree using the workspace `@seasonkit/core` package without a framework.
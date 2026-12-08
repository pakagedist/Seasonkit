# Framework notes and verification status

The supported integration seams are bundler plugins and the framework-independent PHP core. These examples show intended setup; local tests cover the plugin resolver hooks, the core API, and the `examples/react-demo` Vite build and React render (wired into CI).

| Framework | Entry point | Status / boundary |
| --- | --- | --- |
| Vite | `@seasonkit/vite` in `vite.config.js` | Hook-tested; two-season production build verified in `examples/react-demo` (CI); dev server not verified |
| webpack | `new SeasonkitWebpackPlugin()` in `webpack.config.js` | Alias-hook-tested; webpack build not verified |
| React | `SeasonProvider`, `useSeason`, `SeasonImage`, `SeasonPicture`, `IfSeason` | Render-tested in `examples/react-demo` (SSR markup assertions, CI) |
| Next.js | Add the webpack plugin from `next.config.js` | webpack mode only; Turbopack unsupported/unverified |
| Astro | Add the Vite plugin under Astro's Vite configuration | Documented only; build not verified |
| Node SSR | Use `@seasonkit/core` and map resolved files to an app-owned static URL | API tested; server integration not verified |
| Tailwind | Reference CSS custom properties from utilities/theme configuration | Guidance only; Tailwind v3/v4 syntax not tested |
| Storybook | Wrap stories in `SeasonProvider` | Metadata can be overridden; asset set remains the compiled season |
| Laravel | `seasonkit/laravel` provider, Blade helpers, Artisan commands | PHP syntax/Composer metadata checked; no Testbench app run |
| Symfony / WordPress | None | Not implemented in this MVP |

## webpack-based Next.js

```js
const SeasonkitWebpackPlugin = require('@seasonkit/webpack');

module.exports = {
  webpack(config) {
    config.plugins.push(new SeasonkitWebpackPlugin({dir: 'seasons'}));
    return config;
  }
};
```

This is not a Turbopack integration. Confirm the current Next.js build mode before adopting it.

## Astro

Add `seasonkit({dir: 'seasons'})` to the Vite plugins in `astro.config.mjs`, then import logical assets from page/component source. No example build is claimed as verified.

## Node server rendering

Call `resolve()` or `path()` in server code and serve the selected season tree through the application's static-file layer. Do not expose the seasons directory directly without reviewing the app's public-file policy.

## React and Storybook

The build plugin emits one compiled asset catalog. `SeasonProvider` can override the current metadata value for a preview, but it does not fetch another season's files at runtime. To preview different asset sets, rebuild each season or supply a separate compiled catalog.

## Known gaps in this MVP

PHP keeps compiled resolution data in each manager instance and versions asset URLs by content hash, but has no persistent manifest cache or cache-clear lifecycle. The Laravel adapter has no Testbench suite, Octane/queue run, email CID/data embedding, or testing fakes. This checkout also has no configured npm/Packagist release or private security contact.
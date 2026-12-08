# @seasonkit/react

Small React bindings for the build-time `virtual:season` object: `SeasonProvider`, `useSeason`, `SeasonImage`, `SeasonPicture`, and `IfSeason`.

React is a peer dependency. Rendering is verified in `examples/react-demo` (SSR markup assertions against real Vite builds, wired into CI). The provider can override metadata, but the bundler still includes only its compiled season's assets; this is not runtime season switching. The package is unpublished.
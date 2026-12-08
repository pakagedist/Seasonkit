# Demo de integración React

App consumidora aislada que usa los paquetes locales `@seasonkit/react` y `@seasonkit/vite`. Incluye los assets oficiales `default` y `christmas` para probar la selección de imágenes y tokens.

Requiere Node.js 18 o posterior.

```sh
npm ci
npm run dev
```

Abre la URL que muestra Vite. Para iniciar la app con la temporada Christmas:

```sh
npm run dev:christmas
```

La temporada se elige al iniciar o compilar; no cambia en caliente. La app muestra `useSeason`, `SeasonImage`, `SeasonPicture`, `IfSeason` y `SeasonProvider`.

Verificación local:

```sh
npm test
npm run build
npm run build:christmas
```

Las dependencias `file:` apuntan al código de este monorepo. Tras publicar los paquetes, se pueden sustituir por versiones del registry.
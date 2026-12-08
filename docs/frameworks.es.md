# Frameworks y estado de verificación

Las integraciones principales usan plugins de bundler o el núcleo PHP independiente. Los ejemplos muestran la configuración prevista; las pruebas locales cubren los hooks de resolución, el núcleo y el build de Vite y el render de React en `examples/react-demo` (integrado en CI).

| Framework | Integración | Estado / límite |
| --- | --- | --- |
| Vite | `@seasonkit/vite` en `vite.config.js` | Hooks probados; build de producción en dos temporadas verificado en `examples/react-demo` (CI); servidor dev no verificado |
| webpack | `new SeasonkitWebpackPlugin()` en `webpack.config.js` | Alias probado; build de webpack no verificado |
| React | `SeasonProvider`, `useSeason`, `SeasonImage`, `SeasonPicture`, `IfSeason` | Render probado en `examples/react-demo` (aserciones de markup SSR, CI) |
| Next.js | Plugin webpack desde `next.config.js` | Solo webpack; Turbopack no soportado/verificado |
| Astro | Plugin Vite en configuración Astro | Solo documentado; build no verificado |
| Node SSR | `@seasonkit/core` y URL estática gestionada por la app | API probada; servidor no verificado |
| Tailwind | Usar propiedades CSS en utilidades/configuración de tema | Guía; sintaxis v3/v4 no probada |
| Storybook | Envolver historias con `SeasonProvider` | Se puede cambiar metadata; no el catálogo compilado |
| Laravel | Provider, helpers Blade y comandos de `seasonkit/laravel` | Sintaxis/Composer comprobados; sin Testbench |
| Symfony / WordPress | Ninguna | No implementados en este MVP |

## Next basado en webpack

```js
const SeasonkitWebpackPlugin = require('@seasonkit/webpack');

module.exports = {
  webpack(config) {
    config.plugins.push(new SeasonkitWebpackPlugin({dir: 'seasons'}));
    return config;
  }
};
```

No es una integración con Turbopack. Confirma el modo de compilación vigente de Next.js antes de usarla.

## Astro

Añade `seasonkit({dir: 'seasons'})` a los plugins Vite de `astro.config.mjs` e importa las claves lógicas desde páginas o componentes. No se afirma que haya un build de ejemplo verificado.

## Node SSR

Usa `resolve()` o `path()` en el servidor y sirve el árbol activo mediante la capa de archivos estáticos de la app. No expongas directamente la carpeta de temporadas sin revisar la política de archivos públicos.

## React y Storybook

El plugin genera un único catálogo compilado. `SeasonProvider` puede cambiar metadata para una vista previa, pero no descarga archivos de otra temporada en ejecución. Para previsualizar otros assets, recompila o proporciona otro catálogo compilado.

## Límites conocidos

PHP conserva la resolución compilada por instancia y añade hash de contenido a las URLs, pero no tiene caché persistente ni ciclo de limpieza. El adaptador Laravel no incluye suite Testbench, ejecución Octane/colas, embedding de correo CID/data ni fakes de prueba. Este checkout tampoco tiene release de npm/Packagist ni contacto privado de seguridad configurados.
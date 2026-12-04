# 🧭 Plan maestro B — Núcleo JavaScript, CLI y plugins de bundler

Paquetes: `@seasonkit/core`, `@seasonkit/cli`, `@seasonkit/vite`, `@seasonkit/webpack`. Depende del plan A.

## Prompt

Actúa como ingeniero de software senior especializado en tooling de JavaScript/TypeScript, bundlers y publicación en npm. Implementa el lado JS de `seasonkit`: un núcleo sin dependencias de framework, una CLI y plugins que hagan que, al cambiar `APP_SEASON` y ejecutar `npm run dev` o `npm run build`, la aplicación use los estilos e imágenes de esa temporada.

### Objetivo

Que un proyecto JS (React, Vue, Svelte, Astro, Remix o cualquier framework sobre Vite o webpack, y cualquier servidor Node) pueda importar recursos por **clave lógica** y obtener siempre el archivo de la temporada activa, con respaldo a `default`, sin cambiar su código.

### Uso objetivo

```js
// vite.config.ts
import seasons from '@seasonkit/vite'
export default { plugins: [seasons({ dir: 'seasons' })] }

// src/App.tsx
import logo from 'season:images/logo'      // archivo de la temporada activa
import 'season:tokens.css'                  // tokens fusionados (default → base → activa)
import { season } from 'virtual:season'     // { id, name, chain, meta }
```
```
# .env
APP_SEASON=christmas        # o halloween, default, auto
```

Si el bundler no admite el esquema `season:`, usa el prefijo `virtual:season/…` o un alias `@season/…` y documenta la elección. Genera tipos para `season:*` (declaraciones de módulo) y un tipo con las claves disponibles tomadas de `default`.

### Arquitectura

- **`@seasonkit/core`** (TypeScript, ESM + CJS, sin dependencias de runtime): implementa la especificación (lectura de manifiestos, validación con el esquema, selección de temporada, cadena de respaldo, resolución de claves, concatenación de estilos, `auto` por fecha). API pura y testeable: `loadSeasons(dir)`, `pickSeason(env, options)`, `resolveAsset(key, ctx)`, `buildStyles(ctx)`, `validate(dir)`. Acceso al sistema de archivos aislado tras una interfaz para poder probarla en memoria.
- **`@seasonkit/vite`:** plugin con `resolveId`/`load` para `season:*` y para el módulo virtual, que delega la resolución en el núcleo y devuelve la ruta real para que Vite aplique su pipeline normal de recursos (hash, optimización, `base`). Lee el entorno con `loadEnv(mode, root, '')` para aceptar `APP_SEASON` sin el prefijo `VITE_`. Vigila la carpeta de temporadas en desarrollo (recarga al cambiar archivos). Soporta `transformIndexHtml` para `<meta name="theme-color">`, favicon y marcadores `%SEASON:images/favicon%`. Solo los recursos de la temporada activa entran en el build.
- **`@seasonkit/webpack`:** plugin equivalente con `resolve` y un módulo virtual; compatible con la configuración de Next.js basada en webpack y documentando la alternativa para Turbopack si el alias lo permite.
- **`@seasonkit/cli`:** comandos `list`, `use <id>` (escribe `APP_SEASON` en `.env`, con confirmación y sin tocar otras claves), `scaffold <id>` (copia la estructura desde `default`), `validate` (sale con código ≠ 0 si hay errores; apto para CI), `doctor` (comprueba la resolución completa con la temporada activa), `types` (genera las claves tipadas) y `resolve --json` (salida normalizada de la especificación). Respeta `NO_COLOR`, usa `stderr` para errores y los códigos de salida `0/1/2`.

### Requisitos

- Resolución **determinista** y sin trabajo en tiempo de ejecución del navegador: nada de `import.meta.glob` de todas las temporadas.
- Rutas con `node:path`, normalizadas para Windows y POSIX; no uses enlaces simbólicos para «activar» una temporada (fallan en Windows); no copies archivos al repositorio.
- `onMissingSeason`: error en `build` y aviso con respaldo en `dev`, configurable.
- Aviso explícito cuando `auto` se resuelve en compilación («la temporada queda fijada hasta el próximo build»).
- Exportaciones con campo `exports` correcto (ESM/CJS/tipos), `sideEffects` declarado y tamaño del paquete medido y publicado.
- Sin telemetría, sin red, sin ejecutar código del usuario salvo el propio archivo de configuración del bundler.

### Pruebas y validación

- Ejecuta las **pruebas de conformidad del plan A** contra `@seasonkit/core` y compara la salida normalizada.
- Pruebas unitarias del plugin de Vite con una app mínima: cambiar `APP_SEASON` cambia el archivo servido y el hash del build; el build de `christmas` no contiene archivos de `halloween`; la caída a `default` funciona; `season:` desconocido da un error claro.
- Pruebas de integración con un proyecto real de ejemplo para `npm run dev` y `npm run build` en Vite (React) y en webpack.
- Herramientas: Vitest, `tsc --noEmit`, ESLint, `publint`, `arethetypeswrong`, `npm pack --dry-run`, comprobación de matriz de Node (LTS actuales) y de versiones de Vite y webpack (verifica en su documentación cuáles están vigentes).
- Resume lo probado y lo no verificado (por ejemplo, Turbopack).

### Fuentes

- Vite, API de plugins y entorno: https://vite.dev/guide/api-plugin · https://vite.dev/guide/env-and-mode
- Rollup, desarrollo de plugins: https://rollupjs.org/plugin-development/
- webpack, plugins y `resolve`: https://webpack.js.org/api/plugins/ · https://webpack.js.org/configuration/resolve/
- Node, `exports` de paquetes: https://nodejs.org/api/packages.html
- Vitest: https://vitest.dev · publint: https://publint.dev · Are the types wrong: https://arethetypeswrong.github.io
- npm provenance: https://docs.npmjs.com/generating-provenance-statements

### Reglas de ingeniería compartidas (resumen autosuficiente)

- **KISS y YAGNI:** implementa primero el MVP descrito en la fase 1 de este plan; todo lo marcado «después» se deja como punto de extensión documentado, sin código especulativo.
- **Una sola fuente de verdad:** el comportamiento lo define la especificación común (plan A). Si el código y la especificación discrepan, se corrige el código o se propone un cambio versionado de la especificación; nunca se divergen en silencio.
- **Sin telemetría, sin red en tiempo de ejecución o de build** (salvo la instalación de dependencias), sin `eval`, sin ejecutar código de los packs de temporadas. Valida siempre los identificadores (`^[a-z0-9][a-z0-9-]{0,63}$`) y resuelve rutas dentro de la carpeta de temporadas (rechaza `..`, rutas absolutas y enlaces simbólicos que escapen).
- **Errores claros y accionables:** cada error tiene código estable (`E_SEASON_NOT_FOUND`, `E_ASSET_NOT_FOUND`, …), mensaje que dice qué pasó, dónde y cómo arreglarlo, y lista las rutas probadas.
- **Versionado:** SemVer estricto, `CHANGELOG.md`, versión de la especificación declarada en cada paquete y comprobada en tiempo de ejecución.
- **Documentación bilingüe (EN/ES)** coherente con el código: inicio rápido de 1 minuto, guía por framework, referencia de API, solución de problemas y sección «Límites conocidos». Incluye `llms.txt` y una guía corta para agentes de IA.
- **Honestidad:** documenta con claridad lo que es en tiempo de compilación y lo que es en tiempo de ejecución, y qué cambia solo tras reconstruir. No afirmes compatibilidad con un framework o versión que no hayas probado; márcalo como *probado*, *documentado* o *no verificado*.
- **Entrega:** resume archivos creados, pruebas y comprobaciones ejecutadas, límites y pendientes. No des por terminada una fase con pruebas en rojo ni debilites pruebas para ocultar fallos.

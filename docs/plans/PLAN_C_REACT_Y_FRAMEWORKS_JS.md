# 🧭 Plan maestro C — Bindings de React y guías para frameworks JS

Paquete: `@seasonkit/react`, más guías y ejemplos para Next.js, Astro, Node SSR, Tailwind y Storybook. Depende de los planes A y B.

## Prompt

Actúa como ingeniero de software senior especializado en React y en integración con frameworks de JavaScript. Crea una capa fina sobre `@seasonkit/core` y los plugins del plan B, con una API pequeña y ejemplos funcionales por framework.

### Objetivo

Que en React se pueda usar la temporada activa de forma declarativa (componentes e hooks) y que cada framework tenga una guía de configuración verificada con su propio ejemplo ejecutable.

### API de `@seasonkit/react`

- `<SeasonProvider season={…}>`: opcional; por defecto toma la temporada resuelta en compilación. Su `season` permite **forzar** una temporada en pruebas, Storybook o vistas previas.
- `useSeason()`: devuelve `{ id, name, chain, meta, is(id) }`.
- `<SeasonImage name="images/logo" alt="…" />`: renderiza `<img>` con la URL de la temporada activa; admite `srcSet` y `loading`.
- `<SeasonPicture>`: versión con `<source>` por formato, solo si hay variantes declaradas.
- `<IfSeason is="halloween">…</IfSeason>`: renderiza condicionalmente (para detalles decorativos puntuales).
- Todo es compatible con SSR y con componentes de servidor: no uses estado ni efectos en lo que solo lee valores resueltos en compilación.
- Sin dependencias salvo `react` como *peer dependency*; ESM + tipos; menos de ~2 KB gzip, medido.

### Guías y ejemplos (cada uno con repositorio de ejemplo ejecutable)

| Entorno | Qué documentar y probar |
| --- | --- |
| **Vite + React** | Configuración del plugin, `.env`, `npm run dev` y `npm run build`, cambio de temporada |
| **Next.js** | Lectura del entorno en `next.config`, alias para recursos y tokens con webpack, qué ocurre con Turbopack (verifica la documentación vigente antes de afirmar compatibilidad), variables públicas (`NEXT_PUBLIC_…`) si se necesita la temporada en cliente |
| **Astro** | Resolución en build, cero JavaScript enviado para las imágenes, `transformIndexHtml` equivalente en `<head>` |
| **Node SSR (Express, Fastify, Nest)** | Uso del núcleo directamente para obtener rutas o URL en plantillas; servir la carpeta de temporada activa como estático con caché |
| **Tailwind** | Mapear los tokens CSS a la configuración del tema (v3 y v4; verifica la sintaxis vigente) para usar clases como `bg-primary` que cambian con la temporada |
| **Storybook** | Barra de herramientas para forzar una temporada mediante `SeasonProvider` |
| **Pruebas** | Cómo probar componentes con cada temporada (Testing Library + Vitest) |

### Requisitos

- Cambiar `APP_SEASON` y reiniciar/reconstruir es el flujo oficial; el cambio de temporada **en caliente en el navegador** queda fuera del MVP y se documenta como extensión futura (con importaciones dinámicas por temporada).
- Accesibilidad: `alt` obligatorio en `SeasonImage` (error de tipos si falta; cadena vacía permitida para decorativas), y comprobación opcional de contraste para los tokens de cada temporada (usa la validación del plan A).
- Evita parpadeos: los tokens se importan como CSS normal en el paquete, no mediante JavaScript tras el montaje.

### Pruebas y validación

- Pruebas de componentes con Vitest + Testing Library para cada temporada y para el respaldo a `default`.
- Cada ejemplo se compila en CI con `npm run build` para dos temporadas y se verifica que el HTML/CSS resultante contiene los recursos esperados y no los de la otra temporada.
- `tsc --noEmit`, ESLint, `publint`, tamaño medido, matriz de versiones de React (verifica las vigentes).

### Fuentes

- React: https://react.dev · Testing Library: https://testing-library.com/docs/react-testing-library/intro/
- Next.js: https://nextjs.org/docs · Astro: https://docs.astro.build
- Tailwind CSS: https://tailwindcss.com/docs · Storybook: https://storybook.js.org/docs
- Referencia de arquitectura (núcleo + binding): https://www.i18next.com/ · https://react.i18next.com/

### Reglas de ingeniería compartidas (resumen autosuficiente)

- **KISS y YAGNI:** implementa primero el MVP descrito en la fase 1 de este plan; todo lo marcado «después» se deja como punto de extensión documentado, sin código especulativo.
- **Una sola fuente de verdad:** el comportamiento lo define la especificación común (plan A). Si el código y la especificación discrepan, se corrige el código o se propone un cambio versionado de la especificación; nunca se divergen en silencio.
- **Sin telemetría, sin red en tiempo de ejecución o de build** (salvo la instalación de dependencias), sin `eval`, sin ejecutar código de los packs de temporadas. Valida siempre los identificadores (`^[a-z0-9][a-z0-9-]{0,63}$`) y resuelve rutas dentro de la carpeta de temporadas (rechaza `..`, rutas absolutas y enlaces simbólicos que escapen).
- **Errores claros y accionables:** cada error tiene código estable (`E_SEASON_NOT_FOUND`, `E_ASSET_NOT_FOUND`, …), mensaje que dice qué pasó, dónde y cómo arreglarlo, y lista las rutas probadas.
- **Versionado:** SemVer estricto, `CHANGELOG.md`, versión de la especificación declarada en cada paquete y comprobada en tiempo de ejecución.
- **Documentación bilingüe (EN/ES)** coherente con el código: inicio rápido de 1 minuto, guía por framework, referencia de API, solución de problemas y sección «Límites conocidos». Incluye `llms.txt` y una guía corta para agentes de IA.
- **Honestidad:** documenta con claridad lo que es en tiempo de compilación y lo que es en tiempo de ejecución, y qué cambia solo tras reconstruir. No afirmes compatibilidad con un framework o versión que no hayas probado; márcalo como *probado*, *documentado* o *no verificado*.
- **Entrega:** resume archivos creados, pruebas y comprobaciones ejecutadas, límites y pendientes. No des por terminada una fase con pruebas en rojo ni debilites pruebas para ocultar fallos.

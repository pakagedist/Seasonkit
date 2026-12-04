# 🧭 Plan maestro E — Puente Laravel y adaptadores para otros frameworks PHP

Paquetes: `seasonkit/laravel` (primera clase), después `seasonkit/symfony` y un adaptador para WordPress. Depende de los planes A y D.

## Prompt

Actúa como ingeniero de software senior especializado en Laravel y en el desarrollo de paquetes para su ecosistema. Crea el puente de `seasonkit` para Laravel, con una experiencia comparable a la de los paquetes de idiomas de Laravel-Lang (comandos Artisan, descubrimiento automático, configuración publicable) y documenta cómo extenderlo a otros frameworks PHP.

### Objetivo

Que en un proyecto Laravel baste con `composer require seasonkit/laravel`, definir `APP_SEASON` en `.env` y usar helpers y directivas en Blade para que vistas, correos y recursos usen la temporada activa, con respaldo a `default`. Si el proyecto usa Vite, el mismo `.env` alimenta al plugin JS del plan B para los recursos compilados.

### Integración Laravel

- **Descubrimiento automático** del *service provider* mediante `extra.laravel` en `composer.json`; registra `SeasonManager` como *singleton* leyendo `config('seasonkit')` y el entorno de la aplicación.
- **Configuración publicable** (`php artisan vendor:publish --tag=seasonkit-config`): ruta de temporadas (por defecto `resources/seasons`), temporada por defecto, modo `auto`, `onMissingSeason`, almacenamiento de caché y política de publicación de recursos (`active` o `all`).
- **Helpers y facade:** `season()`, `season_asset('images/logo')`, `season_style()`, `Season::is('halloween')`.
- **Blade:** `@season('images/logo')` (URL), `@seasonStyles` (etiquetas `<link>` en orden), `@ifSeason('halloween') … @endifSeason` y el componente `<x-season-image name="images/logo" alt="…" />`.
- **Correos y PDFs:** helper que devuelve URL **absolutas** (necesarias en correos) y opción de incrustar como `data:`/CID cuando se pida.
- **Artisan:** `season:list`, `season:use {id}` (edita `APP_SEASON` en `.env` con confirmación), `season:make {id}` (andamiaje desde `default`), `season:validate` (código de salida ≠ 0 si hay errores), `season:publish` (copia a `public/seasons/{id}` con la política configurada, sin enlaces simbólicos por defecto), `season:cache` y `season:clear`. Mensajes y códigos de salida equivalentes a la CLI JS.
- **Recursos compilados:** guía para proyectos con `laravel-vite-plugin`: añadir `@seasonkit/vite` para los recursos importados desde JS/CSS y usar el paquete PHP para lo renderizado en servidor; ambos leen el mismo `APP_SEASON`.
- **Rendimiento:** manifiesto cacheado e integrado en `php artisan optimize` y `optimize:clear` si el ecosistema lo permite; sin accesos a disco por petición con la caché activa.
- **Octane y colas:** el estado no debe filtrarse entre peticiones; la temporada se resuelve por petición (o se invalida en `auto`) y se documenta el comportamiento en workers de larga vida.
- **Pruebas:** helper `Season::fake('halloween')` y `Season::travelTo('2026-12-20')` para pruebas de aplicación.

### Matriz y compatibilidad

- Verifica en la documentación oficial las versiones de Laravel y de PHP con soporte antes de fijar el rango en `composer.json`, y pruébalas en CI con **Orchestra Testbench**. Marca cada fila como *probada*, *documentada* o *no verificada*.

### Otros frameworks PHP (fase posterior, cada uno con su paquete fino)

| Adaptador | Contenido mínimo |
| --- | --- |
| `seasonkit/symfony` | *Bundle* con configuración, servicio, extensión Twig (`season_asset`, `season_is`) y comandos de consola |
| WordPress | Pequeño plugin/mu-plugin con funciones `seasonkit_asset()` y selector por constante o variable de entorno |
| Genérico (Slim, CodeIgniter, etc.) | Guía de uso directo de `seasonkit/core` con un contenedor de servicios simple |

### Pruebas y validación

- Pruebas de paquete con Orchestra Testbench: registro del provider, configuración, helpers, directivas Blade (compilación y salida), comandos Artisan (código de salida y efectos en `.env`), caché y modo `auto` con fecha simulada.
- Ejecuta las pruebas de conformidad del plan A a través de la capa Laravel con un entorno simulado.
- PHPStan con la extensión de Larastan, Pint, `composer validate --strict`, `composer audit`.
- Aplicación de ejemplo (`examples/laravel`) con Vite y dos temporadas: `npm run build` + `php artisan season:publish` para ambas, comprobando que cambiar `APP_SEASON` cambia vistas, correos y bundle.

### Fuentes

- Desarrollo de paquetes Laravel: https://laravel.com/docs/packages
- Blade y directivas personalizadas: https://laravel.com/docs/blade#extending-blade
- Vite en Laravel: https://laravel.com/docs/vite
- Orchestra Testbench: https://packages.tools/testbench · Larastan: https://github.com/larastan/larastan
- Symfony Bundles: https://symfony.com/doc/current/bundles.html · Twig: https://twig.symfony.com/doc/
- Referencia de experiencia de paquetes: https://laravel-lang.com/

### Reglas de ingeniería compartidas (resumen autosuficiente)

- **KISS y YAGNI:** implementa primero el MVP descrito en la fase 1 de este plan; todo lo marcado «después» se deja como punto de extensión documentado, sin código especulativo.
- **Una sola fuente de verdad:** el comportamiento lo define la especificación común (plan A). Si el código y la especificación discrepan, se corrige el código o se propone un cambio versionado de la especificación; nunca se divergen en silencio.
- **Sin telemetría, sin red en tiempo de ejecución o de build** (salvo la instalación de dependencias), sin `eval`, sin ejecutar código de los packs de temporadas. Valida siempre los identificadores (`^[a-z0-9][a-z0-9-]{0,63}$`) y resuelve rutas dentro de la carpeta de temporadas (rechaza `..`, rutas absolutas y enlaces simbólicos que escapen).
- **Errores claros y accionables:** cada error tiene código estable (`E_SEASON_NOT_FOUND`, `E_ASSET_NOT_FOUND`, …), mensaje que dice qué pasó, dónde y cómo arreglarlo, y lista las rutas probadas.
- **Versionado:** SemVer estricto, `CHANGELOG.md`, versión de la especificación declarada en cada paquete y comprobada en tiempo de ejecución.
- **Documentación bilingüe (EN/ES)** coherente con el código: inicio rápido de 1 minuto, guía por framework, referencia de API, solución de problemas y sección «Límites conocidos». Incluye `llms.txt` y una guía corta para agentes de IA.
- **Honestidad:** documenta con claridad lo que es en tiempo de compilación y lo que es en tiempo de ejecución, y qué cambia solo tras reconstruir. No afirmes compatibilidad con un framework o versión que no hayas probado; márcalo como *probado*, *documentado* o *no verificado*.
- **Entrega:** resume archivos creados, pruebas y comprobaciones ejecutadas, límites y pendientes. No des por terminada una fase con pruebas en rojo ni debilites pruebas para ocultar fallos.

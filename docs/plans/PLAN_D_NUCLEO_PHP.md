# 🧭 Plan maestro D — Núcleo PHP sin dependencia de framework

Paquete Composer: `seasonkit/core`. Depende del plan A. Es el equivalente en PHP de `@seasonkit/core`.

## Prompt

Actúa como ingeniero de software senior especializado en PHP moderno y en publicación de paquetes Composer. Implementa el núcleo PHP de `seasonkit`, independiente de cualquier framework, que cumpla la especificación común y pase las mismas pruebas de conformidad que la versión JS.

### Objetivo

Resolver, en PHP y en tiempo de ejecución, la temporada activa (por `APP_SEASON`, parámetro explícito o fecha en modo `auto`) y devolver rutas y URL de recursos y estilos con respaldo a `default`, con una caché para que el coste por petición sea mínimo.

### API objetivo

```php
use Seasonkit\SeasonManager;

$seasons = SeasonManager::fromDirectory(__DIR__.'/resources/seasons', env: $_ENV);

$seasons->active();                      // Season: id, name, chain, meta
$seasons->path('images/logo');           // ruta de archivo resuelta
$seasons->url('images/logo');            // URL pública (con base y versión)
$seasons->styles();                      // lista ordenada de CSS (default → base → activa)
$seasons->is('halloween');               // bool
$seasons->validate();                    // lista de problemas (errores y avisos)
```

### Requisitos técnicos

- **PHP:** versión mínima moderna (verifica las versiones con soporte activo y declara `php` en `composer.json`), `declare(strict_types=1)`, tipos en todo, clases `final` por defecto, enumeraciones y *readonly* donde aplique. Sin extensiones obligatorias más allá de `json` y `mbstring` si hace falta.
- **Diseño:** PSR-4 para la autocarga, PSR-12 (o el estándar elegido) para el estilo, interfaces pequeñas (`Filesystem`, `Clock`, `Cache` basada en PSR-16, `UrlGenerator`) para poder probar sin disco ni reloj real. Sin dependencias de runtime salvo las PSR necesarias.
- **Caché:** compila las temporadas a un **manifiesto PHP** (`array` devuelto por un archivo, apto para OPcache) con hash de contenido para la versión de URL (`?v=`); invalida al cambiar los archivos (modo desarrollo) y se regenera con un comando en despliegue.
- **Fecha y zona horaria:** el modo `auto` usa un `Clock` inyectable y respeta `APP_SEASON_TZ`; sin `date()` global.
- **Seguridad:** misma validación de ids y de rutas que la especificación (`E_PATH_ESCAPE`); sin `include`/`eval` sobre archivos de temporadas (los manifiestos son JSON); salida de URL siempre escapada por el consumidor y helper `e()` documentado.
- **Excepciones:** una jerarquía con los códigos estables de la especificación y mensajes accionables.
- **CLI mínima independiente** (opcional pero recomendada, con `symfony/console` como dependencia *suggest*): `validate`, `list`, `resolve --json`, `cache`, `clear`, con los mismos códigos de salida que la CLI JS.

### Pruebas y validación

- Ejecuta las **pruebas de conformidad del plan A**: un *test* parametrizado recorre `spec/fixtures` y compara con `expected.json`.
- Pruebas unitarias (PHPUnit o Pest) con sistema de archivos en memoria y reloj falso: `auto` con rangos que cruzan el año, empates, ciclos, escapes de ruta, caché y su invalidación.
- Análisis estático con PHPStan (nivel alto), formato con Laravel Pint o PHP-CS-Fixer, `composer validate --strict`, `composer audit`, matriz de versiones de PHP y de sistemas operativos (Linux y Windows).
- Comprueba que dos peticiones consecutivas no vuelven a leer manifiestos desde disco cuando la caché está activa (prueba con contador de lecturas).

### Fuentes

- Composer: https://getcomposer.org/doc/ · Packagist: https://packagist.org/about
- PSR-4: https://www.php-fig.org/psr/psr-4/ · PSR-16 (caché): https://www.php-fig.org/psr/psr-16/ · PSR-12: https://www.php-fig.org/psr/psr-12/
- PHPUnit: https://phpunit.de · Pest: https://pestphp.com · PHPStan: https://phpstan.org · Pint: https://laravel.com/docs/pint
- Versiones de PHP con soporte: https://www.php.net/supported-versions.php

### Reglas de ingeniería compartidas (resumen autosuficiente)

- **KISS y YAGNI:** implementa primero el MVP descrito en la fase 1 de este plan; todo lo marcado «después» se deja como punto de extensión documentado, sin código especulativo.
- **Una sola fuente de verdad:** el comportamiento lo define la especificación común (plan A). Si el código y la especificación discrepan, se corrige el código o se propone un cambio versionado de la especificación; nunca se divergen en silencio.
- **Sin telemetría, sin red en tiempo de ejecución o de build** (salvo la instalación de dependencias), sin `eval`, sin ejecutar código de los packs de temporadas. Valida siempre los identificadores (`^[a-z0-9][a-z0-9-]{0,63}$`) y resuelve rutas dentro de la carpeta de temporadas (rechaza `..`, rutas absolutas y enlaces simbólicos que escapen).
- **Errores claros y accionables:** cada error tiene código estable (`E_SEASON_NOT_FOUND`, `E_ASSET_NOT_FOUND`, …), mensaje que dice qué pasó, dónde y cómo arreglarlo, y lista las rutas probadas.
- **Versionado:** SemVer estricto, `CHANGELOG.md`, versión de la especificación declarada en cada paquete y comprobada en tiempo de ejecución.
- **Documentación bilingüe (EN/ES)** coherente con el código: inicio rápido de 1 minuto, guía por framework, referencia de API, solución de problemas y sección «Límites conocidos». Incluye `llms.txt` y una guía corta para agentes de IA.
- **Honestidad:** documenta con claridad lo que es en tiempo de compilación y lo que es en tiempo de ejecución, y qué cambia solo tras reconstruir. No afirmes compatibilidad con un framework o versión que no hayas probado; márcalo como *probado*, *documentado* o *no verificado*.
- **Entrega:** resume archivos creados, pruebas y comprobaciones ejecutadas, límites y pendientes. No des por terminada una fase con pruebas en rojo ni debilites pruebas para ocultar fallos.

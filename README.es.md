# Seasonkit

Seasonkit selecciona recursos por temporada mediante `APP_SEASON`. JavaScript resuelve los archivos al ejecutar el bundler; PHP los resuelve por instancia del gestor. Si falta un recurso, se busca en la cadena `extends` hasta llegar a `default`.

> Estos paquetes aún no se publicaron en los registries. Los comandos de instalación muestran el flujo previsto tras el release; durante el desarrollo usa los workspaces y rutas locales.

## JavaScript: Vite

```sh
npm install @seasonkit/core @seasonkit/vite
```

```js
// vite.config.js
import seasonkit from '@seasonkit/vite';

export default {plugins: [seasonkit({dir: 'seasons'})]};
```

```js
import logo from 'season:images/logo';
import 'season:tokens.css';
import season from 'virtual:season';
```

Configura `APP_SEASON=christmas` y reinicia el servidor de desarrollo o recompila. Para webpack usa `@seasonkit/webpack`; los componentes React están en `@seasonkit/react`.

## PHP y Laravel

```sh
composer require seasonkit/core
```

```php
use Seasonkit\SeasonManager;

$seasons = SeasonManager::fromDirectory(__DIR__ . '/seasons', $_ENV);
$logo = $seasons->path('images/logo');
$active = $seasons->active();
```

En Laravel instala `seasonkit/laravel`, configura el mismo `APP_SEASON` y usa `season_asset('images/logo')`, `@seasonStyles` y `@ifSeason('christmas') … @endifSeason` en Blade. Publica la configuración con `php artisan vendor:publish --tag=seasonkit-config`.

## Estructura

```text
seasons/
├── default/
│   ├── season.json
│   ├── tokens.css
│   └── images/logo.svg
└── christmas/
    ├── season.json
    └── images/logo.webp
```

`default/season.json` es obligatorio. Los manifiestos de temporada suelen declarar `"extends":"default"`; las claves lógicas son rutas minúsculas sin extensión. Consulta [el contrato v1](spec/SPEC.es.md), [el inicio rápido](docs/quick-start.es.md) y el [índice de documentación](docs/README.md).

## Comandos

- JavaScript: `seasonkit list`, `seasonkit validate`, `seasonkit resolve --json`, `seasonkit scaffold winter` y `seasonkit use winter --yes`.
- PHP: `php vendor/bin/seasonkit list`, `validate`, `resolve`, `scaffold winter` y `use winter --yes`.
- Laravel añade `season:list`, `season:validate`, `season:make`, `season:use` y `season:publish`.

## Compatibilidad y estado

| Componente | Estado |
| --- | --- |
| Núcleo y CLI JS | Probados en Node 24; sin dependencias externas |
| Plugin de Vite | Pruebas de hooks y build de producción real en dos temporadas verificado en `examples/react-demo` (CI) |
| Plugin de webpack | Pruebas de alias pasan; build real de webpack no verificado |
| Binding React | Renderizado y comprobado en `examples/react-demo` (CI); integración SSR/Next no verificada |
| Núcleo PHP | Conformidad probada en PHP 8.5; matriz PHP 8.2–8.4 solo en CI |
| Laravel 12–13 | Provider, comandos y helpers implementados; Testbench no verificado |
| Next.js, Astro, Node SSR, Tailwind, Storybook | Solo guías; no verificados |
| Symfony y WordPress | No implementados; fuera del MVP |

Este checkout no ha publicado paquetes. No se verificaron disponibilidad de nombres, provenance del registry, auditorías de dependencias ni credenciales de release. Consulta también el [README en inglés](README.md) y las [guías](docs/frameworks.es.md).

Consulta las [mediciones locales de tamaño y latencia](docs/HONEST-NUMBERS.es.md).
Consulta el [estado de implementación](docs/estado-implementacion.es.md) para ver entregas y límites verificados.
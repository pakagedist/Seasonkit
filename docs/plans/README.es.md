# Índice — Librería de temporadas (`seasonkit`) para JavaScript y PHP

Nombre de trabajo: **seasonkit** (verifica que esté libre en npm y Packagist antes de publicar; si no, cámbialo en un solo lugar).

## La idea en una frase

Una carpeta por **temporada o evento** (Navidad, Halloween…) con sus propios logos, imágenes y estilos, nombrados siempre igual. Con **una variable de entorno** (`APP_SEASON=christmas`) la app usa esa carpeta; si falta un archivo en la temporada, cae a `default`. Funciona como un «switch múltiple» de recursos, igual que un diccionario de idiomas pero para la apariencia.

## Qué tienen en común i18next y Laravel-Lang (y qué copiamos)

| Rasgo | i18next / Laravel-Lang | En seasonkit |
| --- | --- | --- |
| Datos en archivos planos dentro del repo | JSON por idioma/namespace; archivos de idioma en `lang/` | Carpeta por temporada con `season.json`, `tokens.css` e imágenes |
| Núcleo independiente + adaptadores finos | `i18next` + `react-i18next`, `next-i18next` | Núcleo JS + plugins Vite/webpack + bindings React; núcleo PHP + puente Laravel |
| Clave lógica estable, valor intercambiable | `t('loaves')` | `season:images/logo` / `season_asset('images/logo')` → archivo activo |
| Idioma de respaldo (fallback) | `fallbackLng` | Cadena `extends` → `default` |
| Comando que falla en CI si falta algo | `i18next-cli status` | `seasonkit validate` / `season:validate` |
| Paquetes instalables de idiomas | Plugins de Laravel-Lang (`lang:add`, `lang:update`) | Plantillas locales de temporadas; distribución npm/Composer queda para una fase posterior |
| Documentación pensada para agentes | `llms.txt`, skill para agentes | `llms.txt` y guía corta para agentes |

## Decisiones de diseño (y por qué)

1. **Resolución en tiempo de compilación en JS.** Con `APP_SEASON` cambia la ruta que usa el bundler y solo los archivos de la temporada activa entran en el build; las demás no pesan. Cambiar la temporada exige reiniciar `npm run dev` o volver a ejecutar `npm run build`.
2. **Resolución en tiempo de ejecución en PHP.** Cada instancia del gestor compila la selección y rutas en memoria; así `auto` puede elegir por fecha sin recompilar. No hay caché persistente del manifiesto en este MVP. Los recursos compilados por Vite en un proyecto Laravel siguen siendo de compilación.
3. **Una especificación común y dos implementaciones.** Los paquetes JS y PHP son independientes, pero pasan las mismas pruebas de conformidad con los mismos datos de prueba, de modo que resuelven igual.
4. **Una sola variable de entorno para ambos mundos** (`APP_SEASON`), de modo que un proyecto Laravel + Vite use el mismo `.env` para PHP y para el bundler.
5. **Estilos por tokens CSS** (variables personalizadas) en vez de duplicar hojas de estilo completas; cada temporada solo redefine lo que cambia.
6. **YAGNI:** el cambio de temporada en vivo en el navegador (sin recompilar) y la distribución de packs en npm/Composer quedan en fases posteriores. Este MVP incluye packs locales de plantilla.

## Planes (orden de ejecución)

| Orden | Archivo | Entrega |
| --- | --- | --- |
| 1 | [Plan A — especificación común](PLAN_A_ESPECIFICACION_COMUN.md) | Especificación, esquema JSON, algoritmo de resolución y pruebas de conformidad compartidas |
| 2 | [Plan B — núcleo JS y bundlers](PLAN_B_NUCLEO_JS_Y_BUNDLERS.md) | `@seasonkit/core`, CLI y plugins para Vite y webpack |
| 3 | [Plan C — React y frameworks JS](PLAN_C_REACT_Y_FRAMEWORKS_JS.md) | Bindings de React y guías para Next, Astro, Node SSR, Tailwind y Storybook |
| 4 | [Plan D — núcleo PHP](PLAN_D_NUCLEO_PHP.md) | `seasonkit/core` para PHP sin dependencia de framework |
| 5 | [Plan E — Laravel y frameworks PHP](PLAN_E_LARAVEL_Y_FRAMEWORKS_PHP.md) | Puente Laravel (Blade, Artisan, Vite) y adaptadores para Symfony y WordPress |
| 6 | [Plan F — packs, documentación y release](PLAN_F_PACKS_DOCS_Y_RELEASE.md) | Packs de temporadas, documentación, calidad, publicación y hoja de ruta |

## Cómo usarlos con tu agente

1. Entrega el [plan A](PLAN_A_ESPECIFICACION_COMUN.md) y verifica que existan el esquema JSON y las pruebas de conformidad.
2. Entrega los [planes B](PLAN_B_NUCLEO_JS_Y_BUNDLERS.md) y [D](PLAN_D_NUCLEO_PHP.md) (pueden ir en paralelo; cada uno depende solo de A).
3. Entrega los [planes C](PLAN_C_REACT_Y_FRAMEWORKS_JS.md) y [E](PLAN_E_LARAVEL_Y_FRAMEWORKS_PHP.md) sobre sus núcleos respectivos.
4. Termina con el [plan F](PLAN_F_PACKS_DOCS_Y_RELEASE.md). Tras cada plan pide: «ejecuta las pruebas, regenera la documentación y dime qué no pudiste verificar».

## Estructura de repositorio recomendada

```
seasonkit/
├── spec/                 # plan A: SPEC.md, schema/, fixtures/ (pruebas de conformidad)
├── packages/
│   ├── js/               # core, cli, vite, webpack, react
│   └── php/              # core, laravel, symfony, wordpress
├── packs/                # ejemplos y packs oficiales (christmas, halloween…)
├── docs/                 # Guías, planes y contexto para agentes (EN/ES)
│   └── plans/            # Índice de arquitectura y planes A–F
└── .github/workflows/
```

Packagist necesita un `composer.json` en la raíz de cada repositorio, así que para publicar los paquetes PHP desde un monorepo se usan espejos de solo lectura generados con una herramienta de *split* (por ejemplo `splitsh-lite`). Si prefieres evitar esa complejidad, usa un repositorio por ecosistema y comparte `spec/` como submódulo versionado.

## Estado de ejecución

Los núcleos, CLI, plugins, bindings, adaptador Laravel, packs locales, documentación y CI están implementados en este checkout. La publicación y las pruebas con aplicaciones reales siguen pendientes; consulta el [estado detallado](../estado-implementacion.es.md) y las [mediciones](../HONEST-NUMBERS.es.md).

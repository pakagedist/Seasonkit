# 🧭 Plan maestro F — Packs de temporadas, documentación, calidad y publicación

Cierra el proyecto: packs reutilizables, documentación para humanos y agentes, CI, publicación y hoja de ruta. Depende de los planes A a E.

## Prompt

Actúa como ingeniero de software senior y responsable de producto técnico. Prepara `seasonkit` para ser reutilizado de forma global, estable y sin complicaciones: packs de temporadas listos para usar, documentación clara, automatización de calidad y un proceso de publicación seguro.

### Objetivo

Que cualquier persona instale el paquete de su ecosistema, copie o instale un pack de temporada, defina `APP_SEASON` y vea el cambio, y que mantener y publicar el proyecto sea reproducible.

### Packs de temporadas (`packs/`)

- Estructura de un pack: una carpeta `season` que cumple la especificación, más `README`, licencia de los recursos y créditos.
- Packs de ejemplo: `default` (plantilla mínima), `christmas`, `halloween`, `new-year`, `valentines`. Con **recursos propios o de licencia libre verificada**; documenta la licencia y la fuente de cada imagen y no incluyas material con derechos de autor ni marcas de terceros.
- Distribución (fase 2): publicar packs como paquetes instalables en **npm** (`@seasonkit/pack-christmas`) y **Composer** (`seasonkit/pack-christmas`), descubiertos automáticamente en `node_modules`/`vendor` y con prioridad por debajo de la carpeta local del proyecto. Comandos `seasonkit add <pack>` y `season:add {pack}`, análogos a `lang:add` de Laravel-Lang.
- Guía para crear un pack propio con `scaffold`, con lista de verificación de calidad (nombres normalizados, tamaños, formatos modernos, contraste).

### Documentación (EN/ES) y archivos para agentes

- `README.md` y `README.es.md`: qué es, inicio en 1 minuto para JS y para PHP, la estructura de carpetas con un diagrama, tabla de compatibilidad por framework, preguntas frecuentes y límites conocidos (compilación frente a ejecución, necesidad de reconstruir).
- Guías: migrar una app existente a temporadas, crear una temporada nueva, programar temporadas con `auto`, despliegue (CI/CD con `APP_SEASON` como variable), accesibilidad y rendimiento de imágenes.
- `llms.txt` y versiones `.md` de cada página; una guía corta para agentes de IA con los comandos exactos y los errores más comunes; un *prompt* listo para pegar («añade temporada X a mi proyecto»).
- Sitio de documentación estático opcional (Docusaurus o VitePress) generado desde `docs/`, sin telemetría.

### Calidad y CI

- Workflow de CI con matriz: pruebas de conformidad en JS y en PHP contra `spec/fixtures` (una sola fuente), pruebas de cada paquete, ejemplos compilados con dos temporadas, linters, análisis estático, `validate` sobre los packs y comprobación de enlaces de la documentación.
- Comprobación de **paridad**: un job ejecuta `resolve --json` en JS y en PHP sobre cada fixture y exige salidas idénticas.
- Auditoría de dependencias (`npm audit`, `composer audit`), escaneo de secretos y revisión de licencias de dependencias y de recursos de los packs.
- Medición y publicación de tamaños (paquetes npm, tamaño de los packs) y tiempos de resolución; registra en `docs/HONEST-NUMBERS.md` lo medido y lo no medido.

### Publicación y mantenimiento

- npm: versionado con Changesets o equivalente, publicación desde CI con *provenance* y 2FA en la cuenta; `files`/`exports` revisados con `npm pack --dry-run`.
- Composer/Packagist: etiquetas SemVer; si es monorepo, espejos de solo lectura por paquete mediante *split*; `composer.json` con `support`, `autoload` y `extra`.
- Política de compatibilidad (SemVer, deprecaciones con aviso de una versión mínima), política de seguridad (`SECURITY.md`, contacto, plazos), guía de contribución, código de conducta y plantillas de incidencias.
- Política de la especificación: los cambios incompatibles suben la versión de `spec` y deben implementarse a la vez en ambos paquetes.

### Hoja de ruta (después del MVP, solo si hay demanda)

1. Cambio de temporada en caliente en el navegador con importaciones dinámicas por temporada.
2. Packs de la comunidad y un índice de descubrimiento.
3. Tokens en JSON con generación de CSS, modo oscuro por temporada y variantes por marca (*multi-tenant*).
4. Optimización de imágenes integrada (formatos modernos y tamaños responsivos) mediante herramientas ya existentes.
5. Adaptadores para más frameworks (Vue, Svelte, Nuxt, CodeIgniter, Drupal).

### Entrega y criterios de aceptación

- Un proyecto de ejemplo JS y uno Laravel donde cambiar **solo** `APP_SEASON` cambia logo, imágenes y colores tras `npm run dev`/`npm run build` o tras recargar (PHP).
- Todas las pruebas de conformidad en verde en ambos lenguajes y la prueba de paridad de salidas.
- Documentación en dos idiomas y `llms.txt` publicados; tabla de compatibilidad con estado real de verificación.

### Fuentes

- Changesets: https://github.com/changesets/changesets · npm provenance: https://docs.npmjs.com/generating-provenance-statements
- Packagist y monorepos con split: https://packagist.org/about · https://github.com/splitsh/lite
- Docusaurus: https://docusaurus.io · VitePress: https://vitepress.dev
- llms.txt: https://llmstxt.org · Keep a Changelog: https://keepachangelog.com
- Referencias: https://www.i18next.com/ · https://laravel-lang.com/ · https://laravel-lang.com/llms.txt

### Reglas de ingeniería compartidas (resumen autosuficiente)

- **KISS y YAGNI:** implementa primero el MVP descrito en la fase 1 de este plan; todo lo marcado «después» se deja como punto de extensión documentado, sin código especulativo.
- **Una sola fuente de verdad:** el comportamiento lo define la especificación común (plan A). Si el código y la especificación discrepan, se corrige el código o se propone un cambio versionado de la especificación; nunca se divergen en silencio.
- **Sin telemetría, sin red en tiempo de ejecución o de build** (salvo la instalación de dependencias), sin `eval`, sin ejecutar código de los packs de temporadas. Valida siempre los identificadores (`^[a-z0-9][a-z0-9-]{0,63}$`) y resuelve rutas dentro de la carpeta de temporadas (rechaza `..`, rutas absolutas y enlaces simbólicos que escapen).
- **Errores claros y accionables:** cada error tiene código estable (`E_SEASON_NOT_FOUND`, `E_ASSET_NOT_FOUND`, …), mensaje que dice qué pasó, dónde y cómo arreglarlo, y lista las rutas probadas.
- **Versionado:** SemVer estricto, `CHANGELOG.md`, versión de la especificación declarada en cada paquete y comprobada en tiempo de ejecución.
- **Documentación bilingüe (EN/ES)** coherente con el código: inicio rápido de 1 minuto, guía por framework, referencia de API, solución de problemas y sección «Límites conocidos». Incluye `llms.txt` y una guía corta para agentes de IA.
- **Honestidad:** documenta con claridad lo que es en tiempo de compilación y lo que es en tiempo de ejecución, y qué cambia solo tras reconstruir. No afirmes compatibilidad con un framework o versión que no hayas probado; márcalo como *probado*, *documentado* o *no verificado*.
- **Entrega:** resume archivos creados, pruebas y comprobaciones ejecutadas, límites y pendientes. No des por terminada una fase con pruebas en rojo ni debilites pruebas para ocultar fallos.

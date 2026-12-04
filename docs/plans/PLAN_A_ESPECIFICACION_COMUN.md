# 🧭 Plan maestro A — Especificación común de temporadas (`seasonkit-spec`)

Define el contrato que cumplen las implementaciones de JavaScript y PHP. Se ejecuta primero.

## Prompt

Actúa como ingeniero de software senior especializado en diseño de librerías y especificaciones multiplataforma. Redacta y valida la especificación `seasonkit-spec` v1, con su esquema JSON y un conjunto de pruebas de conformidad ejecutables por cualquier lenguaje.

### Objetivo

Permitir que una aplicación tenga carpetas ordenadas por temporada o evento, cada una con sus logos, imágenes y estilos propios, y que **una variable de entorno** seleccione cuál se usa. Los nombres lógicos de los recursos son iguales en todas las temporadas; al cambiar la variable solo cambia la ruta física de la que se toman. Si una temporada no define un recurso, se usa el de la temporada base o el de `default`.

### Estructura de carpetas

```
seasons/                       # raíz configurable (SEASONS_DIR; por defecto ./seasons)
├── default/                   # obligatoria: define el conjunto completo de recursos
│   ├── season.json
│   ├── tokens.css             # variables CSS base (--color-primary, --font-display…)
│   ├── theme.css              # opcional: estilos adicionales
│   ├── images/
│   │   ├── logo.svg           # clave lógica: images/logo
│   │   ├── logo-mark.svg
│   │   ├── favicon.svg
│   │   ├── hero.webp
│   │   └── og-image.png
│   └── fonts/                 # opcional
├── christmas/
│   ├── season.json
│   ├── tokens.css             # solo redefine lo que cambia
│   └── images/logo.svg  hero.webp
└── halloween/ …
```

### Contrato

1. **Clave lógica de recurso:** ruta relativa a la carpeta de la temporada, **sin extensión**, con `/` como separador y en minúsculas (`images/logo`). La extensión puede variar entre temporadas (`logo.svg` en una, `logo.png` en otra). Prioridad de extensiones configurable, por defecto: `svg, webp, avif, png, jpg, jpeg, gif, ico, woff2, woff, css, json`.
2. **Identificador de temporada:** `^[a-z0-9][a-z0-9-]{0,63}$`. `default` está reservado.
3. **Manifiesto `season.json`:**
   - `spec` (obligatorio): versión de la especificación, por ejemplo `"1"`.
   - `id` (debe coincidir con el nombre de la carpeta), `name` (texto o mapa por idioma), `description`, `version`.
   - `extends`: id de **una** temporada base (cadena sin ciclos que acaba en `default`).
   - `schedule`: `{ "start": "MM-DD", "end": "MM-DD", "priority": 0 }`. Admite rangos que cruzan el fin de año (`12-15` → `01-06`).
   - `meta`: `themeColor`, `colorScheme` y otros valores simples que los adaptadores pueden inyectar en HTML.
   - `assets`: alias opcionales `{ "images/logo": "images/logo-xmas" }`.
   - Solo en `default`: `requiredAssets: ["images/logo", "images/favicon"]`.
4. **Selección de la temporada activa** (en este orden):
   1. Parámetro explícito del adaptador (por ejemplo, el de las pruebas).
   2. Variable de entorno `APP_SEASON`.
   3. `default`.
   Valores: un id, `default` o `auto`. En `auto` se evalúan los `schedule` con la fecha actual (o `APP_SEASON_DATE=YYYY-MM-DD` para pruebas, y `APP_SEASON_TZ` para la zona horaria); gana la mayor `priority`, luego el rango más corto y luego el id en orden alfabético; si ninguna coincide, `default`.
5. **Algoritmo de resolución de un recurso:** construir la cadena `[activa, …extends…, default]`; recorrerla en orden y devolver el primer archivo que exista, aplicando alias del manifiesto y la prioridad de extensiones. Si no existe en ninguna, error `E_ASSET_NOT_FOUND` con las rutas probadas.
6. **Estilos:** el CSS resultante es la **concatenación en orden** de `tokens.css` (y opcionalmente `theme.css`) de `default`, de cada base y de la activa. Se apoya en la cascada, sin analizar el CSS. Los nombres de variables siguen `--<grupo>-<nombre>` y `default` declara todas las que la app usa.
7. **Errores y modos:** `onMissingSeason: "error" | "warn"` (por defecto error en builds de producción y CI; aviso en desarrollo con caída a `default`). Códigos estables: `E_SEASON_NOT_FOUND`, `E_INVALID_ID`, `E_MANIFEST_INVALID`, `E_EXTENDS_CYCLE`, `E_ASSET_NOT_FOUND`, `E_REQUIRED_ASSET_MISSING`, `E_PATH_ESCAPE`, `E_SPEC_VERSION`.
8. **Validación (`validate`):** esquema del manifiesto, ids, ciclos, recursos requeridos presentes en `default`, recursos huérfanos (existen en una temporada pero no en `default`; advertencia), archivos con extensión desconocida, nombres no normalizados, tamaño máximo por archivo configurable (aviso), y opcionalmente contraste mínimo WCAG entre pares de tokens declarados. Sale con código distinto de cero si hay errores.
9. **Salida normalizada de resolución** (JSON estable que ambos lenguajes producen): `{ spec, active, chain, assets: { clave: rutaRelativa }, styles: [rutas en orden], meta }`.

### Variables de entorno

| Variable | Valor | Uso |
| --- | --- | --- |
| `APP_SEASON` | id, `default` o `auto` | Temporada activa |
| `SEASONS_DIR` | ruta | Raíz de temporadas |
| `APP_SEASON_DATE` | `YYYY-MM-DD` | Fecha simulada (pruebas, `auto`) |
| `APP_SEASON_TZ` | zona IANA | Zona horaria para `auto` |
| `APP_SEASON_STRICT` | `1` / `0` | Fuerza error o aviso ante temporada desconocida |

### Entregables

- `spec/SPEC.md` (EN y ES), `spec/schema/season.schema.json` (JSON Schema), `spec/schema/seasons-output.schema.json`.
- `spec/fixtures/<caso>/` con `tree/` (carpetas de ejemplo), `env.json`, `expected.json`. Casos mínimos: temporada simple, fallback a default, `extends` de dos niveles, base ausente, ciclo, extensión distinta entre temporadas, alias, `auto` con rango que cruza el año y fecha bisiesta, empate de prioridad, id inválido, intento de escape de ruta, recurso requerido ausente, temporada inexistente en modo error y en modo aviso, nombres con mayúsculas, símbolos y espacios (rechazados).
- `spec/CONFORMANCE.md`: cómo ejecutar los casos desde cualquier lenguaje (comando, entrada, salida esperada comparada byte a byte tras normalizar).
- Un validador de referencia en un script mínimo para comprobar la propia especificación.

### Fuentes

- JSON Schema: https://json-schema.org
- Semantic Versioning: https://semver.org
- Zonas horarias IANA: https://www.iana.org/time-zones
- Contraste WCAG: https://www.w3.org/TR/WCAG22/#contrast-minimum
- Referencias de diseño: https://www.i18next.com/ · https://laravel-lang.com/

### Reglas de ingeniería compartidas (resumen autosuficiente)

- **KISS y YAGNI:** implementa primero el MVP descrito en la fase 1 de este plan; todo lo marcado «después» se deja como punto de extensión documentado, sin código especulativo.
- **Una sola fuente de verdad:** el comportamiento lo define la especificación común (plan A). Si el código y la especificación discrepan, se corrige el código o se propone un cambio versionado de la especificación; nunca se divergen en silencio.
- **Sin telemetría, sin red en tiempo de ejecución o de build** (salvo la instalación de dependencias), sin `eval`, sin ejecutar código de los packs de temporadas. Valida siempre los identificadores (`^[a-z0-9][a-z0-9-]{0,63}$`) y resuelve rutas dentro de la carpeta de temporadas (rechaza `..`, rutas absolutas y enlaces simbólicos que escapen).
- **Errores claros y accionables:** cada error tiene código estable (`E_SEASON_NOT_FOUND`, `E_ASSET_NOT_FOUND`, …), mensaje que dice qué pasó, dónde y cómo arreglarlo, y lista las rutas probadas.
- **Versionado:** SemVer estricto, `CHANGELOG.md`, versión de la especificación declarada en cada paquete y comprobada en tiempo de ejecución.
- **Documentación bilingüe (EN/ES)** coherente con el código: inicio rápido de 1 minuto, guía por framework, referencia de API, solución de problemas y sección «Límites conocidos». Incluye `llms.txt` y una guía corta para agentes de IA.
- **Honestidad:** documenta con claridad lo que es en tiempo de compilación y lo que es en tiempo de ejecución, y qué cambia solo tras reconstruir. No afirmes compatibilidad con un framework o versión que no hayas probado; márcalo como *probado*, *documentado* o *no verificado*.
- **Entrega:** resume archivos creados, pruebas y comprobaciones ejecutadas, límites y pendientes. No des por terminada una fase con pruebas en rojo ni debilites pruebas para ocultar fallos.

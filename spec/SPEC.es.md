# Especificación de Seasonkit v1

Estado: borrador para la primera implementación. El valor `spec` de cada manifiesto y resultado normalizado es la cadena `1`.

## Propósito

Una aplicación almacena recursos intercambiables en una carpeta por temporada. Las claves lógicas estables seleccionan el archivo físico de la temporada activa, con herencia y respaldo en `default`. Las integraciones JavaScript resuelven durante la compilación; las de PHP, durante la petición. Ambas deben producir el mismo resultado normalizado para la misma estructura y entorno.

## Estructura

```text
seasons/
├── default/
│   ├── season.json
│   ├── tokens.css
│   ├── theme.css              # opcional
│   ├── images/logo.svg
│   └── fonts/                 # opcional
└── christmas/
    ├── season.json
    ├── tokens.css             # override opcional
    └── images/logo.webp
```

`default/season.json` es obligatorio. El identificador de una temporada es el nombre de su carpeta y debe coincidir con `id` en el manifiesto. `default` está reservado para la temporada base. Los demás identificadores cumplen `^[a-z0-9][a-z0-9-]{0,63}$`.

## Manifiesto

`season.json` es JSON UTF-8 con estos campos:

- `spec`: cadena obligatoria, actualmente `"1"`.
- `id`: identificador obligatorio que coincide con la carpeta.
- `name`: cadena o mapa opcional de idioma a cadena.
- `description`, `version`: cadenas opcionales.
- `extends`: identificador opcional de una temporada base. La cadena no puede tener ciclos y debe terminar en `default`; `default` no puede heredar de otra temporada.
- `schedule`: objeto opcional `{ "start": "MM-DD", "end": "MM-DD", "priority": 0 }`. Las fechas deben ser válidas. Los extremos del rango son inclusivos y puede cruzar el año nuevo.
- `meta`: objeto opcional con valores escalares JSON simples para los adaptadores.
- `assets`: mapa opcional de clave lógica a otra clave lógica. Los alias solo se aplican en la temporada que los declara y usan las reglas normales de extensiones.
- `requiredAssets`: permitido solo en `default`; lista de claves lógicas que deben existir en `default`.

Los campos desconocidos son inválidos en v1. Validar el esquema no sustituye las comprobaciones semánticas, como la coincidencia entre carpeta e id, fechas válidas o ciclos.

## Claves de recursos y rutas seguras

Una clave lógica es una ruta relativa sin extensión, con `/` y segmentos minúsculos que cumplen `[a-z0-9][a-z0-9-]*` (por ejemplo, `images/logo`). Los alias siguen la misma regla. No se permiten rutas absolutas, segmentos `.` o `..`, ni salir de la carpeta de la temporada. Los archivos físicos deben estar debajo de esa carpeta; se rechazan con `E_PATH_ESCAPE` los enlaces simbólicos cuyo destino resuelto quede fuera.

Si una clave no especifica extensión, se prueban en este orden: `svg`, `webp`, `avif`, `png`, `jpg`, `jpeg`, `gif`, `ico`, `woff2`, `woff`, `css`, `json`. Se permite configurar explícitamente la prioridad, pero el orden predeterminado es fijo. La extensión distingue mayúsculas de minúsculas. Las extensiones desconocidas generan avisos de validación y no participan en la resolución.

Las claves emitidas por `resolve` se descubren desde `default`, excepto `season.json`, `tokens.css` y `theme.css`. Toda clave requerida debe existir en `default`. Una temporada puede sobrescribirla con otra extensión física.

## Selección y herencia

Precedencia: temporada explícita del adaptador, `APP_SEASON` y, finalmente, `default`. El valor puede ser un id, `default` o `auto`. Los ids inválidos generan `E_INVALID_ID`.

En modo `auto`, se usa `APP_SEASON_DATE=YYYY-MM-DD` si está definida; si no, la fecha actual en `APP_SEASON_TZ` (zona IANA) o la zona local del proceso. Entre los rangos coincidentes se elige la prioridad más alta, luego el rango de calendario inclusivo más corto y, por último, el id en orden alfabético. Si ninguno coincide, se selecciona `default`.

La cadena de resolución es `[activa, base, ..., default]`. Una base inexistente, un manifiesto inválido o un ciclo produce un código estable. Si no existe la temporada solicitada, el modo estricto genera `E_SEASON_NOT_FOUND`; `APP_SEASON_STRICT=0` permite avisar y usar `default`. Las compilaciones de producción y CI deben usar modo estricto por defecto. Los avisos van a stderr y no alteran el JSON normalizado.

## Resolución de recursos y estilos

Para cada clave lógica descubierta en `default`, se recorre la cadena desde la temporada activa hasta `default`. En cada temporada se aplica su alias para esa clave y se prueban las extensiones configuradas. Se devuelve el primer archivo regular existente. Si no existe, se genera `E_ASSET_NOT_FOUND` con las rutas relativas probadas.

Los estilos se devuelven en orden de cascada: `tokens.css` de `default`, luego cada base y la activa; después se repite el orden con los archivos `theme.css` existentes. No se analiza el CSS. La lista solo incluye rutas existentes.

## Resultado normalizado

El JSON de éxito es UTF-8, termina con salto de línea y contiene, en este orden, `spec`, `active`, `chain`, `assets`, `styles`, `meta`. `chain` va de activa a base; las claves de `assets` se ordenan alfabéticamente; `assets` y `styles` contienen rutas con `/` relativas a la raíz configurada. `meta` es el `meta` del manifiesto activo o `{}`. Las claves de `meta` se ordenan al serializar. No se incluyen rutas absolutas, marcas de tiempo ni valores propios de la máquina.

```json
{
  "spec": "1",
  "active": "christmas",
  "chain": ["christmas", "default"],
  "assets": {"images/logo": "christmas/images/logo.webp"},
  "styles": ["default/tokens.css", "christmas/tokens.css"],
  "meta": {"themeColor": "#b00020"}
}
```

## Códigos de error

Las implementaciones exponen un código estable y un mensaje accionable para: `E_INVALID_ID`, `E_SEASON_NOT_FOUND`, `E_MANIFEST_INVALID`, `E_EXTENDS_CYCLE`, `E_ASSET_NOT_FOUND`, `E_REQUIRED_ASSET_MISSING`, `E_PATH_ESCAPE` y `E_SPEC_VERSION`. El mensaje identifica la temporada, clave o ruta y cómo corregirla; `E_ASSET_NOT_FOUND` incluye las rutas probadas. El resultado normalizado nunca expone rutas absolutas.

## Validación

`validate` comprueba JSON y esquema, identificadores y nombres de carpetas, coincidencia entre id y carpeta, versión de especificación, herencia y ciclos, recursos obligatorios de `default`, contención de rutas, extensiones desconocidas y nombres no normalizados. Los archivos que solo existen en temporadas distintas de `default` son avisos. Los límites de tamaño configurables y el contraste WCAG opcional son extensiones, no requisitos de v1.

La validación termina con código distinto de cero si hay errores. Los avisos no fallan salvo que se active la opción de tratarlos como errores.
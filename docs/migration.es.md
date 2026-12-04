# Migrar desde cambios de temporada manuales

1. Mueve los recursos actuales/base a `seasons/default` sin modificar su contenido.
2. Añade `season.json` con `spec: "1"`, `id: "default"` y solo las claves realmente obligatorias.
3. Sustituye rutas condicionales por claves estables como `images/logo`; conserva un archivo base por clave.
4. Agrega una carpeta estacional a la vez con `extends: "default"`; `seasonkit scaffold` copia la estructura inicial.
5. En PHP, usa `SeasonManager::path()` o `season_asset()` de Laravel. En JS, configura el plugin del bundler e importa `season:<key>`.
6. Valida en modo estricto y compara la selección anterior/nueva antes de eliminar las ramas antiguas.

El build JavaScript elige una temporada por compilación; no sustituye un tema en ejecución que deba variar por usuario.
# Guía para agentes

1. Lee `spec/SPEC.es.md` y el README del paquete antes de editar temporadas.
2. Mantén las mismas claves lógicas; solo puede variar la extensión física.
3. Usa IDs y claves minúsculos; no añadas `..`, rutas absolutas, escapes por symlink ni código ejecutable en packs.
4. Ejecuta `seasonkit validate` (JS) o `php vendor/bin/seasonkit validate` (PHP), y después `npm test` en el checkout de Seasonkit.
5. Ante `E_ASSET_NOT_FOUND`, agrega la clave a `default` o corrige el alias; ante `E_SEASON_NOT_FOUND`, corrige `APP_SEASON` o la herencia; ante `E_PATH_ESCAPE`, elimina la ruta/enlace inseguro.
6. Indica qué builds ejecutaste de verdad. No afirmes que Next/Turbopack, render React, Laravel Testbench, Symfony o WordPress fueron verificados por estas pruebas.

Prompt: Añade la temporada `<id>` con su `season.json`, reutiliza las claves lógicas de default, incorpora solo recursos con licencia y ejecuta el validador del proyecto. No modifiques otras temporadas.
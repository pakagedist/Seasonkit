# Inicio rápido

## 1. Crear la temporada base

Añade `seasons/default/season.json`:

```json
{"spec":"1","id":"default","requiredAssets":["images/logo"]}
```

Agrega `seasons/default/images/logo.svg` y, de forma opcional, `tokens.css` o `theme.css`.

## 2. Crear un override

Añade `seasons/christmas/season.json`:

```json
{"spec":"1","id":"christmas","extends":"default"}
```

Guarda `images/logo.webp` en esa carpeta. La clave lógica sigue siendo `images/logo`, aunque cambie la extensión física.

## 3. Resolver el recurso

En Vite, instala `@seasonkit/vite` e importa `season:images/logo`. En PHP, usa `SeasonManager::fromDirectory($dir, $_ENV)->path('images/logo')`. Configura `APP_SEASON=christmas`; JavaScript requiere recompilar y PHP resuelve al crear el gestor.

## 4. Validar

Ejecuta `seasonkit validate` o `php vendor/bin/seasonkit validate`. En este repositorio, `npm test` ejecuta los fixtures compartidos contra el runner y el núcleo PHP.

La publicación y la verificación de builds reales de frameworks quedan pendientes.
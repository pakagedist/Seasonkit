# Accesibilidad y calidad de recursos

`SeasonImage` y `<x-season-image>` requieren una cadena `alt`; usa `alt=""` solo en imágenes decorativas. Prefiere tokens CSS para los colores y comprueba el contraste en cada combinación de temporada y tema. Seasonkit no analiza CSS ni valida automáticamente contraste WCAG, dimensiones o presupuesto de peso.

Incluye metadata útil y un logo de respaldo en `default`. Mantén los SVG locales y revísalos antes de publicar. Evita IDs controlados por usuarios y no incluyas scripts ejecutables en una carpeta de temporada.
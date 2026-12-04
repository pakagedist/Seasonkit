# Packs locales de temporada

Los packs de `packs/` son plantillas locales, no paquetes de registry. Copia `packs/default/season` a `seasons/default` de tu app y el pack estacional a `seasons/<id>`. El manifiesto estacional hereda de `default`; conserva las claves lógicas y acompaña cualquier arte con licencia y créditos.

Packs originales incluidos: `default`, `christmas`, `halloween`, `new-year` y `valentines`. El arte es SVG sencillo creado para el proyecto; no se incluyen imágenes, fuentes ni logotipos de terceros. No hay descubrimiento automático ni comando `seasonkit add`.

Antes de usar, ejecuta `node scripts/validate-packs.mjs` y el validador de temporadas de tu aplicación. Ajusta dimensiones y revisa contraste WCAG para tu producto; este repositorio no incluye una comprobación automática de contraste.
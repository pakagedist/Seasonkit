# Estado de implementación

El trabajo previsto en los planes A–F está implementado hasta los límites indicados. Una suite de conformidad verde no significa que se hayan ejecutado todos los adaptadores o flujos de publicación.

| Plan | Entrega en este checkout | Pendiente / no verificado |
| --- | --- | --- |
| A — contrato común | Especificación EN/ES, esquemas aplicados por el runner, 18 fixtures y suites Node/PHP | Contraste WCAG, límites de tamaño y biblioteca JSON Schema real fuera del alcance |
| B — núcleo y herramientas JS | Núcleo ESM/CJS, CLI, plugin Vite, aliases/módulos webpack, modos strict/dev, generación de tipos, paquetes limpios según publint y `seasonkit --version` | Sin build real de webpack, servidor de desarrollo, comparación de hashes, compilador TS, ESLint ni pruebas de abstracción del filesystem; un build real de Vite en dos temporadas se ejercita en `examples/react-demo` (CI) |
| C — React y guías JS | Provider/hook/componentes React, guías bilingües y ejemplo Node | Los ejemplos Vite/Next/Astro/Storybook más allá del react-demo no se ejecutan; Tailwind y Turbopack son solo guía; el render de React y el build de Vite se verifican en `examples/react-demo` (CI) |
| D — núcleo PHP | Gestor PHP 8.2+, resolver común, `Clock` inyectable, hash URL, CLI y caché por instancia | Sin manifiesto persistente/PSR-16, interfaces de filesystem/cache/URL, PHPStan, Composer audit ni prueba Windows |
| E — Laravel | Autodescubrimiento, config, binding scoped, helpers/directivas/componente Blade, comandos Artisan y starter de vistas/recursos | Sin Testbench, app Laravel completa, build Vite, Octane/colas, CID/data de correo ni fakes; Symfony/WordPress quedan para fases posteriores |
| F — packs, docs y release | Cinco packs originales con licencia/créditos, docs bilingües, CI, dry-run de paquetes, validadores y mediciones | Sin instalador/descubrimiento de packs, publicación npm/Packagist, provenance/2FA, mirrors split, auditoría de deps/secretos, verificación de nombres ni contacto privado de seguridad |

## Verificado localmente

- Los 18 fixtures pasan en el runner, ambos núcleos y las pruebas JS; también pasa el rechazo de symlinks externos.
- Composer valida core y Laravel; todos los archivos PHP pasan `php -l`.
- Los cinco packs y enlaces Markdown pasan validación; el ejemplo Node resuelve la temporada navideña.
- `npm pack --dry-run` y tiempos de fixture pequeño están en [mediciones honestas](HONEST-NUMBERS.es.md).
- `examples/react-demo` ejecuta un build real de Vite en dos temporadas y aserciones de render SSR de React; está integrado en CI como job `react-demo`.
- Los cinco paquetes JS publicables pasan `publint` sobre sus tarballs.

Las integraciones faltantes requieren dependencias de frameworks; publicar y generar provenance requiere titularidad, remotos y credenciales que no están configurados aquí.
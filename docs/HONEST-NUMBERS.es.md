# Tamaño de paquetes y latencia medida

Ejecuta `npm run measure` desde la raíz para reproducir estas mediciones locales. Los valores se recopilaron el 2026-12-04 con Node 24.22.2 y PHP 8.5.0.

## Archivos npm

`npm pack --dry-run --json` informa el tamaño del tarball; no se escribieron archivos de paquete.

| Paquete | Comprimido | Sin comprimir | Archivos |
| --- | ---: | ---: | ---: |
| `@seasonkit/core` | 6.721 B | 21.758 B | 6 |
| `@seasonkit/cli` | 2.990 B | 6.797 B | 4 |
| `@seasonkit/vite` | 3.488 B | 8.484 B | 5 |
| `@seasonkit/webpack` | 2.895 B | 6.617 B | 5 |
| `@seasonkit/react` | 2.096 B | 4.420 B | 5 |

Los árboles `packs/*/season` contienen 3.413 bytes sin comprimir en 16 archivos; no incluye README, licencias ni créditos.

## Tiempo de resolución

| Runtime | Mediana por llamada |
| --- | ---: |
| Núcleo JavaScript | 255,94 µs |
| Núcleo PHP | 115,13 µs |

Método: 500 llamadas por muestra contra `examples/node/seasons`, cinco muestras JavaScript y cinco procesos PHP CLI separados; se excluye el arranque del proceso. Es un fixture local pequeño, no una carga de producción: no mide build real de bundler, petición Laravel, caché persistente ni instalación de paquete. No se fijó el hardware; las latencias son ilustrativas y no un SLA.

No se verificaron publicación en registries, tamaños Composer, builds Vite/webpack, render React ni Laravel Testbench.
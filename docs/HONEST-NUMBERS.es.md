# Tamaño de paquetes y latencia medida

Ejecuta `npm run measure` desde la raíz para reproducir estas mediciones locales. Los valores se recopilaron el 2026-12-07 con Node 24.22.2 y PHP 8.5.0.

## Archivos npm

`npm pack --dry-run --json` informa el tamaño del tarball; no se escribieron archivos de paquete.

| Paquete | Comprimido | Sin comprimir | Archivos |
| --- | ---: | ---: | ---: |
| `@seasonkit/core` | 6.943 B | 23.818 B | 8 |
| `@seasonkit/cli` | 3.090 B | 7.217 B | 4 |
| `@seasonkit/vite` | 3.578 B | 8.737 B | 5 |
| `@seasonkit/webpack` | 3.008 B | 7.382 B | 6 |
| `@seasonkit/react` | 2.171 B | 4.641 B | 5 |

Los árboles `packs/*/season` contienen 3.413 bytes sin comprimir en 16 archivos; no incluye README, licencias ni créditos.

## Tiempo de resolución

| Runtime | Mediana por llamada |
| --- | ---: |
| Núcleo JavaScript | 606,23 µs |
| Núcleo PHP | 194,56 µs |

Método: 500 llamadas por muestra contra `examples/node/seasons`, cinco muestras JavaScript y cinco procesos PHP CLI separados; se excluye el arranque del proceso. Es un fixture local pequeño, no una carga de producción: no mide build real de bundler, petición Laravel, caché persistente ni instalación de paquete. No se fijó el hardware; las latencias son ilustrativas y no un SLA.

No se verificaron publicación en registries, tamaños Composer, un build real de webpack ni Laravel Testbench. Los builds de producción de Vite y el render de React se ejercitan en `examples/react-demo` (CI).
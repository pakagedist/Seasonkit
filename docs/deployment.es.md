# Despliegue

Configura el mismo `APP_SEASON` en PHP y en el build JavaScript. El build JS fija la temporada en sus archivos; recompila para cambiarla. PHP resuelve al crear el gestor; Laravel registra un binding `scoped` para evitar reutilizarlo entre peticiones en workers persistentes.

Usa `APP_SEASON_DATE=YYYY-MM-DD` para hacer deterministas los builds y pruebas con `auto`, y `APP_SEASON_TZ` para la zona IANA. Mantén activado el modo estricto en producción y CI. Los recursos locales no se ejecutan como código.

`season:publish` de Laravel copia la cadena activa o todas las temporadas según `SEASONKIT_PUBLISH`; revisa el directorio público y el artefacto antes de habilitarlo. El paquete no publica automáticamente en npm ni Packagist.
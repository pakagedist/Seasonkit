# Deployment

Set `APP_SEASON` to the same value for PHP and the JavaScript build. A JS build fixes the selected season into its output; build once per deployment target/season and rebuild to change it. PHP resolves at manager construction; Laravel uses a scoped binding so long-running request workers do not retain the manager across requests.

Use `APP_SEASON_DATE=YYYY-MM-DD` for deterministic `auto` builds/tests and `APP_SEASON_TZ` for the IANA timezone. Keep strict selection enabled in production/CI. Local and installed season resources are not executed as code.

Laravel `season:publish` copies either the active inheritance chain or all seasons according to `SEASONKIT_PUBLISH`; review the public directory and deployment artifact before enabling it. This package does not publish to npm or Packagist automatically.
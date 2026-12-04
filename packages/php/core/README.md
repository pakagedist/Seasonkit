# seasonkit/core

Framework-independent PHP 8.2+ resolver for Seasonkit v1. It has no runtime dependencies. The package is unpublished; `composer require` will work only after a registry release or local path repository setup.

```php
$manager = Seasonkit\SeasonManager::fromDirectory($dir, env: $_ENV);
$manager->active();
$manager->path('images/logo');
$manager->url('images/logo', '/seasons');
$manager->styles();
$manager->validate();
```

The manager compiles selection and paths once per instance, accepts an injectable `Clock`, and adds a cached SHA-256 version to asset URLs. It does not write a persistent PHP manifest cache; use one manager instance per request/job. Conformance runs against the shared `spec/fixtures`.
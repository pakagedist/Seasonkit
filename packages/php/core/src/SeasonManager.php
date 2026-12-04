<?php

declare(strict_types=1);

namespace Seasonkit;

use DateTimeImmutable;
use DateTimeZone;
use FilesystemIterator;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use SplFileInfo;

final class SeasonManager
{
    private const EXTENSIONS = ['svg', 'webp', 'avif', 'png', 'jpg', 'jpeg', 'gif', 'ico', 'woff2', 'woff', 'css', 'json'];
    private const ID_PATTERN = '/^(?:default|[a-z0-9][a-z0-9-]{0,63})$/';
    private const KEY_PATTERN = '/^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/';
    private const MANIFEST_KEYS = ['spec', 'id', 'name', 'description', 'version', 'extends', 'schedule', 'meta', 'assets', 'requiredAssets'];

    private string $root;
    private array $seasons = [];
    private string $activeId;
    private array $chain;
    private array $assetMap;
    private array $stylePaths;
    private array $meta;
    private array $urlVersions = [];
    private readonly Clock $clock;

    public static function fromDirectory(string $directory, array $env = [], ?string $season = null, ?Clock $clock = null): self
    {
        return new self($directory, $env, $season, $clock);
    }

    public function __construct(string $directory, private readonly array $env = [], ?string $explicitSeason = null, ?Clock $clock = null)
    {
        $this->clock = $clock ?? new SystemClock();
        $root = realpath($directory);
        if ($root === false || !is_dir($root)) {
            self::fail('E_SEASON_NOT_FOUND', "Seasons directory {$directory} was not found; create it with a default/season.json.");
        }
        $this->root = $root;
        $this->load();
        foreach (array_keys($this->seasons) as $seasonId) {
            $this->makeChain($seasonId);
        }
        $this->activeId = $this->selectSeason($explicitSeason);
        $this->chain = $this->makeChain($this->activeId);
        $this->checkRequiredAssets();
        $this->assetMap = [];
        foreach ($this->discoverDefaultKeys() as $key) {
            $this->assetMap[$key] = $this->resolveRelativeAsset($key);
        }
        ksort($this->assetMap, SORT_STRING);
        $this->stylePaths = $this->buildStylePaths();
        $this->meta = $this->seasons[$this->activeId]['manifest']['meta'] ?? [];
        $this->sortRecursive($this->meta);
    }

    public function active(): Season
    {
        $manifest = $this->seasons[$this->activeId]['manifest'];
        $name = $manifest['name'] ?? $this->activeId;
        if (is_array($name)) {
            $name = $name[$this->env['APP_LOCALE'] ?? 'en'] ?? $name['en'] ?? reset($name) ?: $this->activeId;
        }
        return new Season($this->activeId, (string) $name, $this->chain, $this->meta);
    }

    public function path(string $key): string
    {
        if (!isset($this->assetMap[$key])) {
            $this->validateKey($key, 'asset request');
            $attempts = [];
            foreach ($this->chain as $id) {
                $season = $this->seasons[$id];
                $alias = $season['manifest']['assets'][$key] ?? $key;
                $this->validateKey($alias, "{$id}/season.json");
                foreach (self::EXTENSIONS as $extension) {
                    $attempts[] = "{$id}/{$alias}.{$extension}";
                }
            }
            self::fail('E_ASSET_NOT_FOUND', "Asset {$key} was not found; tried " . implode(', ', $attempts) . '.');
        }
        return $this->root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $this->assetMap[$key]);
    }

    public function url(string $key, string $baseUrl = '', ?string $version = null): string
    {
        $relative = $this->assetMap[$key] ?? null;
        if ($relative === null) {
            $this->path($key);
        }
        $encoded = implode('/', array_map('rawurlencode', explode('/', $relative)));
        if ($version === null) {
            $version = $this->urlVersions[$key] ??= substr(hash_file('sha256', $this->path($key)), 0, 12);
        }
        return rtrim($baseUrl, '/') . '/' . $encoded . '?v=' . rawurlencode($version);
    }

    public function styles(): array
    {
        return array_map(fn (string $relative): string => $this->root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relative), $this->stylePaths);
    }

    public function is(string $id): bool
    {
        return $this->activeId === $id;
    }

    public function resolve(): array
    {
        return [
            'spec' => '1',
            'active' => $this->activeId,
            'chain' => $this->chain,
            'assets' => $this->assetMap === [] ? (object) [] : $this->assetMap,
            'styles' => $this->stylePaths,
            'meta' => $this->meta === [] ? (object) [] : $this->meta,
        ];
    }

    public function validate(bool $warningsAsErrors = false): array
    {
        $warnings = [];
        $errors = [];
        try {
            foreach ($this->seasons as $id => $season) {
                $this->walkFiles($season, function (string $relative) use ($id, &$warnings): void {
                    if (in_array($relative, ['season.json', 'tokens.css', 'theme.css'], true)) {
                        return;
                    }
                    $extension = pathinfo($relative, PATHINFO_EXTENSION);
                    if (!in_array($extension, self::EXTENSIONS, true)) {
                        $warnings[] = ['code' => 'W_UNKNOWN_EXTENSION', 'message' => "{$id}/{$relative} uses an unsupported extension."];
                        return;
                    }
                    try {
                        $key = substr($relative, 0, -(strlen($extension) + 1));
                        $this->validateKey($key, "{$id}/{$relative}");
                        if ($id !== 'default' && !array_key_exists($key, $this->defaultKeySet())) {
                            $warnings[] = ['code' => 'W_ORPHAN_ASSET', 'message' => "{$id}/{$relative} has no matching default asset."];
                        }
                    } catch (SeasonException $exception) {
                        $errors[] = ['code' => $exception->errorCode, 'message' => $exception->getMessage()];
                    }
                });
            }
        } catch (SeasonException $exception) {
            $errors[] = ['code' => $exception->errorCode, 'message' => $exception->getMessage()];
        }
        if ($warningsAsErrors) {
            foreach ($warnings as $warning) {
                $errors[] = $warning + ['severity' => 'error'];
            }
        }
        return ['errors' => $errors, 'warnings' => $warnings];
    }

    public function seasons(): array
    {
        $result = [];
        foreach ($this->seasons as $id => $season) {
            $result[] = [
                'id' => $id,
                'name' => $season['manifest']['name'] ?? $id,
                'extends' => $season['manifest']['extends'] ?? ($id === 'default' ? null : 'default'),
                'schedule' => $season['manifest']['schedule'] ?? null,
            ];
        }
        return $result;
    }

    private static function fail(string $code, string $message): never
    {
        throw new SeasonException($code, $message);
    }

    private function load(): void
    {
        $entries = scandir($this->root);
        if ($entries === false) {
            self::fail('E_MANIFEST_INVALID', 'Cannot read the seasons directory.');
        }
        foreach ($entries as $entry) {
            if ($entry === '.' || $entry === '..') {
                continue;
            }
            $fullPath = $this->root . DIRECTORY_SEPARATOR . $entry;
            if (is_link($fullPath)) {
                $real = realpath($fullPath);
                if ($real === false || !$this->inside($this->root, $real)) {
                    self::fail('E_PATH_ESCAPE', "Season link {$entry} resolves outside the seasons directory.");
                }
                if (is_dir($real)) {
                    self::fail('E_MANIFEST_INVALID', "Symbolic season directory {$entry} is not supported; use a real directory.");
                }
                continue;
            }
            if (!is_dir($fullPath)) {
                continue;
            }
            $this->validateId($entry);
            $manifestPath = $fullPath . DIRECTORY_SEPARATOR . 'season.json';
            if (!is_file($manifestPath)) {
                self::fail('E_MANIFEST_INVALID', "Season {$entry} has no season.json manifest.");
            }
            $this->checkedRealPath($manifestPath, $fullPath, "{$entry}/season.json");
            $contents = file_get_contents($manifestPath);
            try {
                $manifestObject = json_decode($contents === false ? '' : $contents, false, 512, JSON_THROW_ON_ERROR);
            } catch (\JsonException $exception) {
                self::fail('E_MANIFEST_INVALID', "Season {$entry} has invalid season.json: {$exception->getMessage()}");
            }
            $manifest = json_decode(json_encode($manifestObject, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
            $this->validateManifest($manifest, $entry, $manifestObject);
            $this->seasons[$entry] = ['id' => $entry, 'directory' => $fullPath, 'manifest' => $manifest];
        }
        if (!isset($this->seasons['default'])) {
            self::fail('E_SEASON_NOT_FOUND', 'Required default season is missing; add seasons/default/season.json.');
        }
        ksort($this->seasons, SORT_STRING);
    }

    private function validateManifest(mixed $manifest, string $id, mixed $manifestObject): void
    {
        if (!$manifestObject instanceof \stdClass || !is_array($manifest)) {
            self::fail('E_MANIFEST_INVALID', "Season {$id} manifest must be a JSON object.");
        }
        foreach (array_keys($manifest) as $key) {
            if (!in_array($key, self::MANIFEST_KEYS, true)) {
                self::fail('E_MANIFEST_INVALID', "Season {$id} has unknown manifest field {$key}.");
            }
        }
        if (($manifest['spec'] ?? null) !== '1') {
            self::fail('E_SPEC_VERSION', "Season {$id} uses an unsupported spec; use spec \"1\".");
        }
        if (($manifest['id'] ?? null) !== $id) {
            self::fail('E_MANIFEST_INVALID', "Season {$id} manifest id must match its directory.");
        }
        if (property_exists($manifestObject, 'name') && !is_string($manifestObject->name)
            && (!$manifestObject->name instanceof \stdClass || !is_array($manifest['name']) || array_filter($manifest['name'], 'is_string') !== $manifest['name'] || $manifest['name'] === [])) {
            self::fail('E_MANIFEST_INVALID', "Season {$id} name must be a string or a locale-to-string object.");
        }
        foreach (['description', 'version'] as $field) {
            if (property_exists($manifestObject, $field) && !is_string($manifest[$field])) {
                self::fail('E_MANIFEST_INVALID', "Season {$id} {$field} must be a string.");
            }
        }
        if (property_exists($manifestObject, 'extends') && (!is_string($manifest['extends']) || !$this->validId($manifest['extends']) || $manifest['extends'] === $id)) {
            self::fail('E_MANIFEST_INVALID', "Season {$id} has an invalid extends value.");
        }
        if ($id === 'default' && property_exists($manifestObject, 'extends')) {
            self::fail('E_MANIFEST_INVALID', 'The default season cannot extend another season.');
        }
        if ($id !== 'default' && property_exists($manifestObject, 'requiredAssets')) {
            self::fail('E_MANIFEST_INVALID', "requiredAssets is only permitted in default/season.json, not {$id}.");
        }
        if (property_exists($manifestObject, 'schedule')) {
            $schedule = $manifest['schedule'];
            if (!$manifestObject->schedule instanceof \stdClass || !is_array($schedule) || array_diff(array_keys($schedule), ['start', 'end', 'priority']) !== []
                || !$this->validMonthDay($schedule['start'] ?? null) || !$this->validMonthDay($schedule['end'] ?? null)
                || (array_key_exists('priority', $schedule) && !is_int($schedule['priority']))) {
                self::fail('E_MANIFEST_INVALID', "Season {$id} has an invalid schedule; use valid MM-DD dates and an integer priority.");
            }
        }
        if (property_exists($manifestObject, 'meta')) {
            if (!$manifestObject->meta instanceof \stdClass || !is_array($manifest['meta']) || array_filter($manifest['meta'], fn ($value): bool => $value !== null && !is_string($value) && !is_int($value) && !is_float($value) && !is_bool($value)) !== []) {
                self::fail('E_MANIFEST_INVALID', "Season {$id} meta must contain only simple JSON scalar values.");
            }
        }
        if (property_exists($manifestObject, 'assets')) {
            if (!$manifestObject->assets instanceof \stdClass || !is_array($manifest['assets'])) {
                self::fail('E_MANIFEST_INVALID', "Season {$id} assets must be an object.");
            }
            foreach ($manifest['assets'] as $key => $target) {
                $this->validateKey((string) $key, "{$id}/season.json");
                $this->validateKey($target, "{$id}/season.json");
            }
        }
        if (property_exists($manifestObject, 'requiredAssets')) {
            if (!is_array($manifest['requiredAssets']) || !array_is_list($manifest['requiredAssets'])) {
                self::fail('E_MANIFEST_INVALID', 'Season default requiredAssets must be an array.');
            }
            foreach (array_unique($manifest['requiredAssets']) as $key) {
                $this->validateKey($key, 'default/season.json');
            }
            if (count(array_unique($manifest['requiredAssets'])) !== count($manifest['requiredAssets'])) {
                self::fail('E_MANIFEST_INVALID', 'Season default requiredAssets must not contain duplicates.');
            }
        }
    }

    private function validId(string $id): bool
    {
        return preg_match(self::ID_PATTERN, $id) === 1;
    }

    private function validateId(string $id): void
    {
        if (!$this->validId($id)) {
            self::fail('E_INVALID_ID', "Invalid season directory {$id}; use lowercase letters, digits, and hyphens.");
        }
    }

    private function validateKey(mixed $key, string $context): string
    {
        if (!is_string($key) || str_starts_with($key, '/') || str_contains($key, '\\') || in_array('..', explode('/', $key), true) || in_array('.', explode('/', $key), true)) {
            self::fail('E_PATH_ESCAPE', "Unsafe logical asset key in {$context}; use a normalized relative key such as images/logo.");
        }
        if (preg_match(self::KEY_PATTERN, $key) !== 1) {
            self::fail('E_MANIFEST_INVALID', "Invalid logical asset key in {$context}; use lowercase normalized path segments.");
        }
        return $key;
    }

    private function inside(string $root, string $target): bool
    {
        return $target === $root || str_starts_with($target, rtrim($root, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR);
    }

    private function checkedRealPath(string $file, string $root, string $relative): ?string
    {
        $real = realpath($file);
        if ($real === false) {
            return null;
        }
        if (!$this->inside($root, $real)) {
            self::fail('E_PATH_ESCAPE', "Path {$relative} resolves outside its season directory; remove the escaping symlink.");
        }
        return is_file($real) ? $real : null;
    }

    private function validMonthDay(mixed $value): bool
    {
        if (!is_string($value) || preg_match('/^\d{2}-\d{2}$/', $value) !== 1) {
            return false;
        }
        $date = DateTimeImmutable::createFromFormat('!Y-m-d', '2000-' . $value, new DateTimeZone('UTC'));
        return $date !== false && $date->format('m-d') === $value;
    }

    private function parseIsoDate(mixed $value): string
    {
        if (!is_string($value) || preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) !== 1) {
            self::fail('E_MANIFEST_INVALID', 'APP_SEASON_DATE must use YYYY-MM-DD.');
        }
        $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value, new DateTimeZone('UTC'));
        if ($date === false || $date->format('Y-m-d') !== $value) {
            self::fail('E_MANIFEST_INVALID', 'APP_SEASON_DATE must be a valid calendar date.');
        }
        return $date->format('m-d');
    }

    private function dateIndex(string $monthDay): int
    {
        $date = DateTimeImmutable::createFromFormat('!Y-m-d', '2000-' . $monthDay, new DateTimeZone('UTC'));
        return (int) $date->format('z');
    }

    private function autoSeason(): string
    {
        if (array_key_exists('APP_SEASON_DATE', $this->env)) {
            $day = $this->parseIsoDate($this->env['APP_SEASON_DATE']);
        } else {
            $timeZoneName = $this->env['APP_SEASON_TZ'] ?? date_default_timezone_get();
            if (!in_array($timeZoneName, DateTimeZone::listIdentifiers(DateTimeZone::ALL_WITH_BC), true)) {
                self::fail('E_MANIFEST_INVALID', 'APP_SEASON_TZ must be a valid IANA timezone.');
            }
            try {
                $zone = new DateTimeZone($timeZoneName);
            } catch (\Exception) {
                self::fail('E_MANIFEST_INVALID', 'APP_SEASON_TZ must be a valid IANA timezone.');
            }
            $day = $this->clock->now($zone)->setTimezone($zone)->format('m-d');
        }
        $today = $this->dateIndex($day);
        $matches = [];
        foreach ($this->seasons as $id => $season) {
            $schedule = $season['manifest']['schedule'] ?? null;
            if ($id === 'default' || $schedule === null) {
                continue;
            }
            $start = $this->dateIndex($schedule['start']);
            $end = $this->dateIndex($schedule['end']);
            $matchesRange = $start <= $end ? $today >= $start && $today <= $end : $today >= $start || $today <= $end;
            if (!$matchesRange) {
                continue;
            }
            $length = $end < $start ? $end + 366 - $start + 1 : $end - $start + 1;
            $matches[] = ['id' => $id, 'priority' => $schedule['priority'] ?? 0, 'length' => $length];
        }
        usort($matches, static fn (array $left, array $right): int => $right['priority'] <=> $left['priority']
            ?: $left['length'] <=> $right['length']
            ?: strcmp($left['id'], $right['id']));
        return $matches[0]['id'] ?? 'default';
    }

    private function selectSeason(?string $explicitSeason): string
    {
        $selected = $explicitSeason ?? $this->env['APP_SEASON'] ?? 'default';
        if ($selected !== 'auto') {
            $this->validateId($selected);
        } else {
            $selected = $this->autoSeason();
        }
        if (!isset($this->seasons[$selected])) {
            if (($this->env['APP_SEASON_STRICT'] ?? null) === '0') {
                fwrite(STDERR, "Warning: season {$selected} not found; falling back to default.\n");
                return 'default';
            }
            self::fail('E_SEASON_NOT_FOUND', "Season {$selected} was not found; add seasons/{$selected} or set APP_SEASON to an installed season.");
        }
        return $selected;
    }

    private function makeChain(string $active): array
    {
        $chain = [];
        $seen = [];
        $id = $active;
        while (true) {
            if (isset($seen[$id])) {
                self::fail('E_EXTENDS_CYCLE', "Season inheritance contains a cycle at {$id}; remove one extends link.");
            }
            if (!isset($this->seasons[$id])) {
                self::fail('E_SEASON_NOT_FOUND', "Season {$id} is referenced but missing; add its directory or change extends.");
            }
            $seen[$id] = true;
            $chain[] = $id;
            if ($id === 'default') {
                return $chain;
            }
            $id = $this->seasons[$id]['manifest']['extends'] ?? 'default';
        }
    }

    private function findPhysicalFile(array $season, string $key, array &$attempts): ?string
    {
        foreach (self::EXTENSIONS as $extension) {
            $relative = "{$key}.{$extension}";
            $attempts[] = $season['id'] . '/' . $relative;
            $file = $season['directory'] . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relative);
            if (!file_exists($file) && !is_link($file)) {
                continue;
            }
            if ($this->checkedRealPath($file, $season['directory'], $relative) !== null) {
                return $season['id'] . '/' . $relative;
            }
        }
        return null;
    }

    private function resolveRelativeAsset(string $key): string
    {
        $attempts = [];
        foreach ($this->chain as $id) {
            $season = $this->seasons[$id];
            $alias = $season['manifest']['assets'][$key] ?? $key;
            $this->validateKey($alias, "{$id}/season.json");
            $resolved = $this->findPhysicalFile($season, $alias, $attempts);
            if ($resolved !== null) {
                return $resolved;
            }
        }
        self::fail('E_ASSET_NOT_FOUND', "Asset {$key} was not found; tried " . implode(', ', $attempts) . '.');
    }

    private function walkFiles(array $season, callable $callback): void
    {
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($season['directory'], FilesystemIterator::SKIP_DOTS),
            RecursiveIteratorIterator::SELF_FIRST,
        );
        foreach ($iterator as $entry) {
            if (!$entry instanceof SplFileInfo) {
                continue;
            }
            $relative = str_replace(DIRECTORY_SEPARATOR, '/', substr($entry->getPathname(), strlen($season['directory']) + 1));
            if ($entry->isLink()) {
                $real = $this->checkedRealPath($entry->getPathname(), $season['directory'], $relative);
                if ($real !== null) {
                    $callback($relative);
                } elseif (is_dir($entry->getPathname())) {
                    self::fail('E_MANIFEST_INVALID', "Symbolic directory {$season['id']}/{$relative} is not supported; use a real directory.");
                }
                continue;
            }
            if ($entry->isFile()) {
                $callback($relative);
            }
        }
    }

    private function discoverDefaultKeys(): array
    {
        $keys = [];
        $this->walkFiles($this->seasons['default'], function (string $relative) use (&$keys): void {
            if (in_array($relative, ['season.json', 'tokens.css', 'theme.css'], true)) {
                return;
            }
            $extension = pathinfo($relative, PATHINFO_EXTENSION);
            if (!in_array($extension, self::EXTENSIONS, true)) {
                return;
            }
            $key = substr($relative, 0, -(strlen($extension) + 1));
            $this->validateKey($key, 'default/' . $relative);
            $keys[$key] = true;
        });
        $result = array_keys($keys);
        sort($result, SORT_STRING);
        return $result;
    }

    private function checkRequiredAssets(): void
    {
        foreach ($this->seasons['default']['manifest']['requiredAssets'] ?? [] as $key) {
            $attempts = [];
            if ($this->findPhysicalFile($this->seasons['default'], $key, $attempts) === null) {
                self::fail('E_REQUIRED_ASSET_MISSING', "Required default asset {$key} is missing; add it under seasons/default.");
            }
        }
    }

    private function buildStylePaths(): array
    {
        $styles = [];
        foreach (['tokens.css', 'theme.css'] as $filename) {
            foreach (array_reverse($this->chain) as $id) {
                $file = $this->seasons[$id]['directory'] . DIRECTORY_SEPARATOR . $filename;
                if (file_exists($file)) {
                    $this->checkedRealPath($file, $this->seasons[$id]['directory'], $filename);
                    if (is_file($file)) {
                        $styles[] = $id . '/' . $filename;
                    }
                }
            }
        }
        return $styles;
    }

    private function defaultKeySet(): array
    {
        $keys = [];
        foreach ($this->discoverDefaultKeys() as $key) {
            $keys[$key] = true;
        }
        return $keys;
    }

    private function sortRecursive(array &$value): void
    {
        if (!array_is_list($value)) {
            ksort($value, SORT_STRING);
        }
        foreach ($value as &$item) {
            if (is_array($item)) {
                $this->sortRecursive($item);
            }
        }
    }
}
<?php

declare(strict_types=1);

require __DIR__ . '/../src/SeasonException.php';
require __DIR__ . '/../src/Clock.php';
require __DIR__ . '/../src/SystemClock.php';
require __DIR__ . '/../src/Season.php';
require __DIR__ . '/../src/SeasonManager.php';

use Seasonkit\SeasonException;
use Seasonkit\SeasonManager;
use Seasonkit\Clock;

function normalized(mixed $value): mixed
{
    if ($value instanceof stdClass) {
        $value = (array) $value;
    }
    if (!is_array($value)) {
        return $value;
    }
    if (array_is_list($value)) {
        return array_map('normalized', $value);
    }
    ksort($value, SORT_STRING);
    foreach ($value as &$item) {
        $item = normalized($item);
    }
    return $value;
}

$fixtures = dirname(__DIR__, 4) . '/spec/fixtures';
$directories = glob($fixtures . '/*', GLOB_ONLYDIR) ?: [];
sort($directories, SORT_STRING);
$failures = 0;

foreach ($directories as $directory) {
    $name = basename($directory);
    $input = json_decode((string) file_get_contents($directory . '/env.json'), true, 512, JSON_THROW_ON_ERROR);
    $expected = json_decode((string) file_get_contents($directory . '/expected.json'), true, 512, JSON_THROW_ON_ERROR);
    try {
        $manager = SeasonManager::fromDirectory($directory . '/tree/seasons', $input, $input['explicit'] ?? null);
        $actual = $manager->resolve();
    } catch (SeasonException $exception) {
        $actual = ['error' => $exception->errorCode];
    }
    if (normalized($actual) === normalized($expected)) {
        fwrite(STDOUT, "PASS {$name}\n");
    } else {
        $failures++;
        fwrite(STDERR, "FAIL {$name}: expected " . json_encode($expected) . ', got ' . json_encode($actual) . "\n");
    }
}

$simple = SeasonManager::fromDirectory($fixtures . '/simple/tree/seasons', ['APP_SEASON' => 'christmas']);
$logoPath = $simple->path('images/logo');
$logoVersion = substr(hash_file('sha256', $logoPath), 0, 12);
if (!$simple->active()->is('christmas') || !is_file($logoPath) || $simple->url('images/logo', 'https://example.test/assets') !== "https://example.test/assets/christmas/images/logo-alt.webp?v={$logoVersion}") {
    $failures++;
    fwrite(STDERR, "FAIL SeasonManager path/url API\n");
} else {
    fwrite(STDOUT, "PASS SeasonManager path/url API\n");
}

$clock = new class implements Clock {
    public function now(\DateTimeZone $timeZone): \DateTimeImmutable
    {
        return new \DateTimeImmutable('2026-12-20 12:00:00', $timeZone);
    }
};
$scheduled = SeasonManager::fromDirectory($fixtures . '/auto-rollover/tree/seasons', ['APP_SEASON' => 'auto'], null, $clock);
if (!$scheduled->is('christmas')) {
    $failures++;
    fwrite(STDERR, "FAIL injected clock selection\n");
} else {
    fwrite(STDOUT, "PASS injected clock selection\n");
}

$temporary = __DIR__ . '/.tmp-symlink-' . bin2hex(random_bytes(6));
$defaultDirectory = $temporary . '/seasons/default';
mkdir($defaultDirectory . '/images', 0777, true);
file_put_contents($defaultDirectory . '/season.json', '{"spec":"1","id":"default"}');
file_put_contents($temporary . '/outside.svg', '<svg/>');
symlink($temporary . '/outside.svg', $defaultDirectory . '/images/logo.svg');
try {
    SeasonManager::fromDirectory($temporary . '/seasons');
    $failures++;
    fwrite(STDERR, "FAIL symlink escape was accepted\n");
} catch (SeasonException $exception) {
    if ($exception->errorCode !== 'E_PATH_ESCAPE') {
        $failures++;
        fwrite(STDERR, "FAIL symlink escape returned {$exception->errorCode}\n");
    } else {
        fwrite(STDOUT, "PASS symlink escape rejection\n");
    }
} finally {
    unlink($defaultDirectory . '/images/logo.svg');
    unlink($defaultDirectory . '/season.json');
    unlink($temporary . '/outside.svg');
    rmdir($defaultDirectory . '/images');
    rmdir($defaultDirectory);
    rmdir($temporary . '/seasons');
    rmdir($temporary);
}

exit($failures === 0 ? 0 : 1);
<?php

declare(strict_types=1);

require __DIR__ . '/../packages/php/core/src/SeasonException.php';
require __DIR__ . '/../packages/php/core/src/Clock.php';
require __DIR__ . '/../packages/php/core/src/SystemClock.php';
require __DIR__ . '/../packages/php/core/src/Season.php';
require __DIR__ . '/../packages/php/core/src/SeasonManager.php';

use Seasonkit\SeasonManager;

$directory = $argv[1] ?? '';
$iterations = isset($argv[2]) ? (int) $argv[2] : 500;
$start = hrtime(true);
for ($index = 0; $index < $iterations; $index++) {
    SeasonManager::fromDirectory($directory, ['APP_SEASON' => 'christmas']);
}
fwrite(STDOUT, (string) ((hrtime(true) - $start) / $iterations / 1000));
<?php

declare(strict_types=1);

namespace Seasonkit\Laravel\Facades;

use Illuminate\Support\Facades\Facade;
use Seasonkit\SeasonManager;

final class Season extends Facade
{
    protected static function getFacadeAccessor(): string
    {
        return SeasonManager::class;
    }
}
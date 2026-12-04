<?php

declare(strict_types=1);

namespace Seasonkit;

use DateTimeImmutable;
use DateTimeZone;

final class SystemClock implements Clock
{
    public function now(DateTimeZone $timeZone): DateTimeImmutable
    {
        return new DateTimeImmutable('now', $timeZone);
    }
}
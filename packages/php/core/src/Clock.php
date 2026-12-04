<?php

declare(strict_types=1);

namespace Seasonkit;

use DateTimeImmutable;
use DateTimeZone;

interface Clock
{
    public function now(DateTimeZone $timeZone): DateTimeImmutable;
}
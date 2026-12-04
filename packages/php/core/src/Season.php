<?php

declare(strict_types=1);

namespace Seasonkit;

final readonly class Season
{
    public function __construct(
        public string $id,
        public string $name,
        public array $chain,
        public array $meta,
    ) {
    }

    public function is(string $id): bool
    {
        return $this->id === $id;
    }
}
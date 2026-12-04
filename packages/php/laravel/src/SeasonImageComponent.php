<?php

declare(strict_types=1);

namespace Seasonkit\Laravel;

use Illuminate\View\Component;

final class SeasonImageComponent extends Component
{
    public function __construct(
        public readonly string $name,
        public readonly string $alt,
        public readonly ?string $srcSet = null,
        public readonly ?string $loading = null,
    ) {
    }

    public function render(): string
    {
        return 'seasonkit::components.season-image';
    }
}
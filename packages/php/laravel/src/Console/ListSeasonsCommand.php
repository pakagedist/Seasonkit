<?php

declare(strict_types=1);

namespace Seasonkit\Laravel\Console;

use Illuminate\Console\Command;
use Seasonkit\SeasonManager;

final class ListSeasonsCommand extends Command
{
    protected $signature = 'season:list';
    protected $description = 'List available seasons';

    public function handle(SeasonManager $seasons): int
    {
        foreach ($seasons->seasons() as $season) {
            $this->line($season['id'] . "\t" . (is_string($season['name']) ? $season['name'] : $season['id']));
        }
        return self::SUCCESS;
    }
}
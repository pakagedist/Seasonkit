<?php

declare(strict_types=1);

namespace Seasonkit\Laravel\Console;

use Illuminate\Console\Command;
use Seasonkit\SeasonManager;

final class ValidateSeasonCommand extends Command
{
    protected $signature = 'season:validate {--warnings-as-errors}';
    protected $description = 'Validate the configured season tree';

    public function handle(SeasonManager $seasons): int
    {
        $result = $seasons->validate((bool) $this->option('warnings-as-errors'));
        foreach ($result['warnings'] as $problem) {
            $this->warn($problem['code'] . ': ' . $problem['message']);
        }
        foreach ($result['errors'] as $problem) {
            $this->error($problem['code'] . ': ' . $problem['message']);
        }
        if ($result['errors'] !== []) {
            return self::FAILURE;
        }
        $this->info('Season tree is valid.');
        return self::SUCCESS;
    }
}
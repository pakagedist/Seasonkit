<?php

declare(strict_types=1);

namespace Seasonkit\Laravel\Console;

use Illuminate\Console\Command;
use Seasonkit\SeasonManager;

final class UseSeasonCommand extends Command
{
    protected $signature = 'season:use {id} {--yes}';
    protected $description = 'Set APP_SEASON in the application environment file';

    public function handle(SeasonManager $seasons): int
    {
        $id = (string) $this->argument('id');
        if (preg_match('/^(?:default|[a-z0-9][a-z0-9-]{0,63})$/', $id) !== 1) {
            $this->error('Provide a valid season id.');
            return self::FAILURE;
        }
        if (!in_array($id, array_column($seasons->seasons(), 'id'), true)) {
            $this->error("Season {$id} does not exist.");
            return self::FAILURE;
        }
        if (!$this->option('yes') && !$this->confirm('Update APP_SEASON in .env?')) {
            return self::SUCCESS;
        }
        $file = $this->laravel->environmentFilePath();
        $contents = is_file($file) ? (string) file_get_contents($file) : '';
        if (preg_match('/^\s*APP_SEASON\s*=.*$/m', $contents)) {
            $contents = preg_replace('/^\s*APP_SEASON\s*=.*$/m', 'APP_SEASON=' . $id, $contents, 1) ?? $contents;
        } else {
            $contents = rtrim($contents, "\r\n") . "\nAPP_SEASON={$id}\n";
        }
        file_put_contents($file, $contents);
        return self::SUCCESS;
    }
}
<?php

declare(strict_types=1);

namespace Seasonkit\Laravel\Console;

use Illuminate\Console\Command;
use Seasonkit\SeasonManager;

final class MakeSeasonCommand extends Command
{
    protected $signature = 'season:make {id}';
    protected $description = 'Create a season directory extending default';

    public function handle(SeasonManager $seasons): int
    {
        $id = (string) $this->argument('id');
        if (preg_match('/^[a-z0-9][a-z0-9-]{0,63}$/', $id) !== 1 || $id === 'default') {
            $this->error('Provide a valid non-default season id.');
            return self::FAILURE;
        }
        $directory = (string) config('seasonkit.directory');
        $target = $directory . DIRECTORY_SEPARATOR . $id;
        if (is_dir($target)) {
            $this->error("Season {$id} already exists.");
            return self::FAILURE;
        }
        $base = $directory . DIRECTORY_SEPARATOR . 'default';
        $this->copyTree($base, $target);
        file_put_contents($target . DIRECTORY_SEPARATOR . 'season.json', json_encode(['spec' => '1', 'id' => $id, 'extends' => 'default'], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . PHP_EOL);
        return self::SUCCESS;
    }

    private function copyTree(string $source, string $target): void
    {
        if (!is_dir($source)) {
            throw new \RuntimeException('The default season directory does not exist.');
        }
        if (!is_dir($target)) {
            mkdir($target, 0777, true);
        }
        foreach (new \FilesystemIterator($source) as $entry) {
            if ($entry->getFilename() === 'season.json') {
                continue;
            }
            if ($entry->isLink()) {
                throw new \RuntimeException('Season scaffolding does not copy symbolic links.');
            }
            $destination = $target . DIRECTORY_SEPARATOR . $entry->getFilename();
            if ($entry->isDir()) {
                $this->copyTree($entry->getPathname(), $destination);
            } elseif ($entry->isFile()) {
                copy($entry->getPathname(), $destination);
            }
        }
    }
}
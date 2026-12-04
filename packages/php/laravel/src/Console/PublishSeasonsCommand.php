<?php

declare(strict_types=1);

namespace Seasonkit\Laravel\Console;

use Illuminate\Console\Command;
use Seasonkit\SeasonManager;

final class PublishSeasonsCommand extends Command
{
    protected $signature = 'season:publish';
    protected $description = 'Copy season files to public/seasons';

    public function handle(SeasonManager $manager): int
    {
        $source = (string) config('seasonkit.directory');
        $destination = public_path('seasons');
        $ids = config('seasonkit.publish') === 'all'
            ? array_column($manager->seasons(), 'id')
            : $manager->active()->chain;
        foreach ($ids as $id) {
            $this->copyTree($source . DIRECTORY_SEPARATOR . $id, $destination . DIRECTORY_SEPARATOR . $id);
        }
        $this->info('Published season files to public/seasons.');
        return self::SUCCESS;
    }

    private function copyTree(string $source, string $target): void
    {
        if (!is_dir($source)) {
            throw new \RuntimeException("Season directory {$source} does not exist.");
        }
        if (!is_dir($target)) {
            mkdir($target, 0777, true);
        }
        foreach (new \FilesystemIterator($source) as $entry) {
            if ($entry->isLink()) {
                throw new \RuntimeException('Publishing does not copy symbolic links.');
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
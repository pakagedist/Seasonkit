<?php

declare(strict_types=1);

namespace Seasonkit\Laravel;

use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ServiceProvider;
use Seasonkit\Laravel\Console\ListSeasonsCommand;
use Seasonkit\Laravel\Console\MakeSeasonCommand;
use Seasonkit\Laravel\Console\PublishSeasonsCommand;
use Seasonkit\Laravel\Console\UseSeasonCommand;
use Seasonkit\Laravel\Console\ValidateSeasonCommand;
use Seasonkit\SeasonManager;

final class SeasonkitServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__ . '/../config/seasonkit.php', 'seasonkit');
        $factory = static function ($app): SeasonManager {
            $config = $app['config']->get('seasonkit');
            $env = array_filter([
                'APP_SEASON' => $config['season'] ?? null,
                'APP_SEASON_DATE' => $config['date'] ?? null,
                'APP_SEASON_TZ' => $config['timezone'] ?? null,
                'APP_SEASON_STRICT' => $config['strict'] ?? '1',
            ], static fn ($value): bool => $value !== null);
            return SeasonManager::fromDirectory($config['directory'], $env);
        };
        $this->app->scoped(SeasonManager::class, $factory);
    }

    public function boot(): void
    {
        $this->publishes([
            __DIR__ . '/../config/seasonkit.php' => config_path('seasonkit.php'),
        ], 'seasonkit-config');
        $this->loadViewsFrom(__DIR__ . '/../resources/views', 'seasonkit');
        Blade::directive('season', static fn (string $expression): string => "<?php echo e(season_asset({$expression})); ?>");
        Blade::directive('seasonStyles', static fn (): string => '<?php echo season_styles(); ?>');
        Blade::directive('ifSeason', static fn (string $expression): string => "<?php if (season()->is({$expression})): ?>");
        Blade::directive('endifSeason', static fn (): string => '<?php endif; ?>');
        Blade::component(SeasonImageComponent::class, 'season-image');
        if ($this->app->runningInConsole()) {
            $this->commands([
                ListSeasonsCommand::class,
                UseSeasonCommand::class,
                MakeSeasonCommand::class,
                ValidateSeasonCommand::class,
                PublishSeasonsCommand::class,
            ]);
        }
    }
}
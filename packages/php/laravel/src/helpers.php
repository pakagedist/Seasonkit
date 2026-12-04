<?php

declare(strict_types=1);

use Illuminate\Support\HtmlString;
use Seasonkit\Season as SeasonValue;
use Seasonkit\SeasonManager;

if (!function_exists('season')) {
    function season(): SeasonValue
    {
        return app(SeasonManager::class)->active();
    }
}

if (!function_exists('season_asset')) {
    function season_asset(string $key, bool $absolute = false): string
    {
        $base = (string) config('seasonkit.public_url', '/seasons');
        $url = app(SeasonManager::class)->url($key, $base);
        return $absolute ? url($url) : $url;
    }
}

if (!function_exists('season_styles')) {
    function season_styles(): HtmlString
    {
        $base = rtrim((string) config('seasonkit.public_url', '/seasons'), '/');
        $styles = app(SeasonManager::class)->resolve()['styles'];
        $links = array_map(static function (string $style) use ($base): string {
            $href = htmlspecialchars($base . '/' . $style, ENT_QUOTES, 'UTF-8');
            return '<link rel="stylesheet" href="' . $href . '">';
        }, $styles);
        return new HtmlString(implode("\n", $links));
    }
}

if (!function_exists('season_style')) {
    function season_style(): HtmlString
    {
        return season_styles();
    }
}
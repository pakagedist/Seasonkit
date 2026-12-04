<?php

return [
    'directory' => env('SEASONKIT_DIR', resource_path('seasons')),
    'season' => env('APP_SEASON'),
    'date' => env('APP_SEASON_DATE'),
    'timezone' => env('APP_SEASON_TZ'),
    'strict' => env('APP_SEASON_STRICT', '1'),
    'public_url' => env('SEASONKIT_PUBLIC_URL', '/seasons'),
    'publish' => env('SEASONKIT_PUBLISH', 'active'),
];
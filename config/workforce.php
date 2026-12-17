<?php

return [
    'founder' => [
        'email' => env('FOUNDER_EMAIL', 'founder@indoez.ai'),
        'password' => env('FOUNDER_PASSWORD', 'password'),
    ],

    // Demo data is anchored to this date so relative labels stay stable.
    'demo_date' => env('WORKFORCE_DEMO_DATE', '2027-01-05'),

    // IANA zone used to render every date shown in the UI.
    'timezone' => env('WORKFORCE_TIMEZONE', 'Asia/Jakarta'),

    'ai' => [
        // Master kill switch: turn off without redeploying.
        'enabled' => env('WORKFORCE_AI_ENABLED', true),
        'driver' => env('WORKFORCE_AI_DRIVER', 'fake'),
        'openai' => [
            'key' => env('OPENAI_API_KEY'),
            'model' => env('OPENAI_MODEL', 'gpt-4o-mini'),
            'base_url' => env('OPENAI_BASE_URL', 'https://api.openai.com/v1'),
            'timeout' => env('OPENAI_TIMEOUT', 90),
        ],
    ],

    'n8n' => [
        'base_url' => env('N8N_BASE_URL'),
        'api_key' => env('N8N_API_KEY'),
        'webhook_url' => env('N8N_WEBHOOK_URL'),
        'callback_secret' => env('N8N_CALLBACK_SECRET'),
    ],
];

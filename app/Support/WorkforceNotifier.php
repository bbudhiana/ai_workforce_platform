<?php

namespace App\Support;

use App\Events\WorkforceUpdated;
use Illuminate\Support\Facades\Event;
use Throwable;

class WorkforceNotifier
{
    /**
     * Tell authenticated tabs that the workspace changed. Never fails the request
     * that triggered it (Reverb down, queue down, tests, CLI).
     */
    public static function changed(): void
    {
        try {
            Event::dispatch(new WorkforceUpdated);
        } catch (Throwable $exception) {
            report($exception);
        }
    }
}

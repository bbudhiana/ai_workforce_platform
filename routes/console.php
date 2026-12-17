<?php

use Illuminate\Support\Facades\Schedule;

// Housekeeping only; agent runs and workflow runs are event driven.
Schedule::command('queue:prune-failed', ['--hours' => 168])->weekly()->withoutOverlapping();
Schedule::command('queue:prune-batches', ['--hours' => 168])->weekly()->withoutOverlapping();
Schedule::command('workforce:digest')->dailyAt('07:00')->timezone(config('workforce.timezone'))->withoutOverlapping();

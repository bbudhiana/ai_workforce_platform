<?php

namespace App\Support;

use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;

/**
 * One place that turns stored UTC timestamps into the labels the UI shows.
 * Relative words (Today/Tomorrow/Yesterday) are resolved in the workspace zone
 * so a label is never a frozen string.
 */
class WorkforceClock
{
    public static function zone(): string
    {
        return (string) config('workforce.timezone', 'Asia/Jakarta');
    }

    /**
     * Payload the browser uses for the topbar date and dispatching defaults.
     *
     * @return array<string, mixed>
     */
    public static function build(?CarbonInterface $at = null): array
    {
        $now = ($at ? Carbon::instance($at) : Carbon::now())->tz(self::zone());

        return [
            'iso' => $now->toDateString(),
            'label' => $now->format('D · F Y'),
            'monthLabel' => $now->format('F Y'),
            'year' => (int) $now->year,
            'month' => (int) $now->month,
            'day' => (int) $now->day,
            'daysInMonth' => (int) $now->daysInMonth,
            // 0 = Monday … 6 = Sunday, for the marketing calendar grid.
            'firstWeekday' => (int) $now->copy()->startOfMonth()->dayOfWeekIso - 1,
        ];
    }

    public static function dayLabel(CarbonInterface $at): string
    {
        $target = Carbon::instance($at)->tz(self::zone())->startOfDay();
        $today = Carbon::now(self::zone())->startOfDay();
        $days = (int) (($target->getTimestamp() - $today->getTimestamp()) / 86400);

        return match ($days) {
            0 => 'Today',
            1 => 'Tomorrow',
            -1 => 'Yesterday',
            default => $target->format('M j'),
        };
    }

    public static function dateTimeLabel(CarbonInterface $at): string
    {
        $local = Carbon::instance($at)->tz(self::zone());

        return self::dayLabel($local).' · '.$local->format('H:i');
    }
}

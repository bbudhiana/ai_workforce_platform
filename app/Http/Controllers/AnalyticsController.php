<?php

namespace App\Http\Controllers;

use App\Support\WorkforceAnalytics;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AnalyticsController extends Controller
{
    public function export(Request $request): Response
    {
        $period = $request->query('period') === 'previous' ? 'previous' : 'current';
        $analytics = WorkforceAnalytics::build();

        $rows = [['Agent', 'Role', 'Delivered', 'Target', 'Utilization %', 'Quality %']];

        foreach ($analytics['agents'] as $entry) {
            /** @var array<string, mixed> $agent */
            $agent = $entry['agent'];
            $delivered = (int) ($period === 'previous' ? $entry['previousDelivered'] : $entry['delivered']);
            $target = (int) $agent['monthlyTarget'];
            $utilization = $target === 0 ? 0 : (int) round(($delivered / $target) * 100);

            $rows[] = [
                $agent['name'],
                $agent['role'],
                $delivered,
                $target,
                $utilization,
                $agent['successRate'],
            ];
        }

        $csv = collect($rows)
            ->map(fn (array $row) => collect($row)->map(fn ($value) => '"'.str_replace('"', '""', (string) $value).'"')->implode(','))
            ->implode("\n");

        $label = $period === 'previous' ? 'previous-30-days' : 'last-30-days';

        return response("\u{FEFF}".$csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="indoez-agent-productivity-'.$label.'.csv"',
        ]);
    }
}

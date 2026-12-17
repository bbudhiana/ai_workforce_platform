<?php

namespace App\Http\Controllers;

use App\Models\Agent;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AnalyticsController extends Controller
{
    public function export(Request $request): Response
    {
        $period = $request->query('period') === 'previous' ? 'previous-30-days' : 'last-30-days';

        $rows = [['Agent', 'Role', 'Delivered', 'Target', 'Utilization %', 'Quality %']];

        foreach (Agent::orderBy('sort_order')->get() as $agent) {
            $utilization = $agent->monthly_target === 0
                ? 0
                : (int) round(($agent->monthly_done / $agent->monthly_target) * 100);

            $rows[] = [
                $agent->name,
                $agent->role,
                $agent->monthly_done,
                $agent->monthly_target,
                $utilization,
                $agent->success_rate,
            ];
        }

        $csv = collect($rows)
            ->map(fn (array $row) => collect($row)->map(fn ($value) => '"'.str_replace('"', '""', (string) $value).'"')->implode(','))
            ->implode("\n");

        return response("\u{FEFF}".$csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="indoez-agent-productivity-'.$period.'.csv"',
        ]);
    }
}

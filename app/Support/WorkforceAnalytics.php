<?php

namespace App\Support;

use App\Enums\TaskStatus;
use App\Models\Agent;
use App\Models\AgentRun;
use App\Models\Approval;
use App\Models\Task;
use App\Models\WorkflowRun;
use Illuminate\Support\Carbon;

/**
 * Computes the Analytics page from real rows. Two 30-day windows (current and
 * previous) are compared so every KPI and chart bar has a server-side origin.
 */
class WorkforceAnalytics
{
    private const WINDOW_DAYS = 30;

    private const HOURS_PER_TASK = 3;

    private const COST_PER_RUN_IDR = 2500;

    /**
     * @return array<string, mixed>
     */
    public static function build(): array
    {
        $now = Carbon::now();
        $currentStart = $now->copy()->subDays(self::WINDOW_DAYS)->startOfDay();
        $previousStart = $currentStart->copy()->subDays(self::WINDOW_DAYS);

        $current = self::window($currentStart, $now);
        $previous = self::window($previousStart, $currentStart);
        $previous['weeklyPrev'] = $previous['weekly'];
        $current['weeklyPrev'] = $previous['weekly'];

        $agents = Agent::orderBy('sort_order')->get()->map(function (Agent $agent) use ($currentStart, $previousStart, $now) {
            $done = Task::where('agent_id', $agent->id)
                ->where('status', TaskStatus::Completed)
                ->whereBetween('completed_at', [$currentStart, $now])
                ->count();
            $prevDone = Task::where('agent_id', $agent->id)
                ->where('status', TaskStatus::Completed)
                ->whereBetween('completed_at', [$previousStart, $currentStart])
                ->count();

            return [
                'id' => $agent->id,
                'delivered' => $done,
                'previousDelivered' => $prevDone,
                'trend' => self::trendLabel($prevDone, $done),
                'agent' => [
                    'id' => $agent->id,
                    'name' => $agent->name,
                    'role' => $agent->role,
                    'department' => $agent->department,
                    'initials' => $agent->initials,
                    'accent' => $agent->accent,
                    'status' => $agent->status->value,
                    'focus' => $agent->focus,
                    'mandate' => $agent->mandate,
                    'monthlyDone' => $agent->monthly_done,
                    'monthlyTarget' => $agent->monthly_target,
                    'successRate' => $agent->success_rate,
                    'autonomy' => $agent->autonomy,
                    'skills' => $agent->skills,
                ],
            ];
        })->values()->all();

        return [
            'current' => $current,
            'previous' => $previous,
            'agents' => $agents,
        ];
    }

    /**
     * @return array{tasks: int, onTime: int, hoursSaved: int, costPerTask: float, approvalHours: float, weekly: array<int, int>, automationSuccess: int}
     */
    private static function window(Carbon $start, Carbon $end): array
    {
        $completed = Task::where('status', TaskStatus::Completed)
            ->whereBetween('completed_at', [$start, $end]);

        $tasks = (clone $completed)->count();

        $onTime = (clone $completed)
            ->whereNotNull('due_at')
            ->whereColumn('completed_at', '<=', 'due_at')
            ->count();

        // On-time is only meaningful for tasks that had a due date.
        $withDue = (clone $completed)->whereNotNull('due_at')->count();

        $runs = AgentRun::whereBetween('finished_at', [$start, $end])->count();
        $costPerTask = $tasks > 0 ? round(($runs * self::COST_PER_RUN_IDR) / $tasks / 1000, 1) : 0.0;

        $decided = Approval::whereIn('status', ['approved', 'rejected'])
            ->whereBetween('decided_at', [$start, $end])
            ->whereNotNull('decided_at')
            ->get();

        $approvalHours = $decided->isEmpty()
            ? 0.0
            : round($decided->avg(fn (Approval $approval) => max(0, $approval->decided_at->diffInMinutes($approval->created_at)) / 60), 1);

        $weekly = array_fill(0, 5, 0);
        $bucket = max(1, (int) ceil(self::WINDOW_DAYS / 5));
        foreach ((clone $completed)->get(['completed_at']) as $task) {
            if (! $task->completed_at) {
                continue;
            }
            $day = (int) floor($start->diffInDays($task->completed_at));
            $weekly[min(4, intdiv($day, $bucket))]++;
        }

        $totalRuns = WorkflowRun::whereBetween('started_at', [$start, $end])->count();
        $failedRuns = WorkflowRun::whereBetween('started_at', [$start, $end])
            ->where('status', 'failed')
            ->count();

        return [
            'tasks' => $tasks,
            'onTime' => $withDue > 0 ? (int) round(($onTime / $withDue) * 100) : 100,
            'hoursSaved' => $tasks * self::HOURS_PER_TASK,
            'costPerTask' => $costPerTask,
            'approvalHours' => $approvalHours,
            'weekly' => $weekly,
            'automationSuccess' => $totalRuns > 0 ? (int) round((($totalRuns - $failedRuns) / $totalRuns) * 100) : 100,
        ];
    }

    private static function trendLabel(int $prevDone, int $done): string
    {
        $delta = $done - $prevDone;

        if ($delta > 0) {
            return "+{$delta} tasks";
        }

        return $delta < 0 ? "{$delta} tasks" : '0 tasks';
    }
}

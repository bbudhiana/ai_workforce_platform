<?php

namespace App\Support;

use App\Enums\ActivityKind;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Activity;
use App\Models\Agent;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

class TaskIntake
{
    /**
     * Create a task plus its activity entry. Shared by the task form and agent instructions.
     *
     * @param  array{title: string, description?: ?string, project?: ?string, priority?: string, due?: ?string, status?: ?string, source?: ?string}  $input
     */
    public static function assign(Agent $agent, ?int $founderId, array $input): Task
    {
        $due = self::resolveDue($input['due'] ?? null);

        $task = Task::create([
            'id' => 't-'.Str::lower((string) Str::ulid()),
            'project_id' => Project::firstOrCreate([
                'name' => trim($input['project'] ?? '') ?: 'Founder Requests',
            ])->id,
            'agent_id' => $agent->id,
            'created_by' => $founderId,
            'title' => $input['title'],
            'description' => trim($input['description'] ?? '') ?: 'No extra brief was added. The agent will confirm scope before starting.',
            'status' => $input['status'] ?? TaskStatus::Backlog->value,
            'priority' => $input['priority'] ?? TaskPriority::Medium->value,
            'source' => $input['source'] ?? 'founder',
            'due' => $due['label'],
            'due_at' => $due['at'],
        ]);

        Activity::create([
            'id' => 'act-'.Str::lower((string) Str::ulid()),
            'text' => "{$agent->name} received a new task: “".Str::limit($task->title, 58, '…').'”',
            'context' => $agent->department,
            'kind' => ActivityKind::Task,
            'occurred_at' => now(),
        ]);

        return $task;
    }

    /**
     * Accepts an ISO date (yyyy-mm-dd) from the UI; anything else stays a free-text label.
     *
     * @return array{label: string, at: ?Carbon}
     */
    private static function resolveDue(?string $due): array
    {
        $due = trim((string) $due);

        if ($due === '') {
            return ['label' => 'Next week', 'at' => null];
        }

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $due)) {
            $at = Carbon::parse($due, WorkforceClock::zone())->startOfDay();

            return ['label' => WorkforceClock::dayLabel($at), 'at' => $at];
        }

        return ['label' => $due, 'at' => null];
    }
}

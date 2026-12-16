<?php

namespace App\Support;

use App\Enums\ActivityKind;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Activity;
use App\Models\Agent;
use App\Models\Project;
use App\Models\Task;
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
            'due' => trim($input['due'] ?? '') ?: 'Next week',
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
}

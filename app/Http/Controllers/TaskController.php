<?php

namespace App\Http\Controllers;

use App\Contracts\AgentOrchestrator;
use App\Enums\ActivityKind;
use App\Enums\ApprovalStatus;
use App\Enums\TaskStatus;
use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\UpdateTaskStatusRequest;
use App\Jobs\RunAgentTask;
use App\Models\Activity;
use App\Models\Agent;
use App\Models\Approval;
use App\Models\Task;
use App\Support\TaskIntake;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TaskController extends Controller
{
    public function store(StoreTaskRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $agent = Agent::findOrFail((string) $data['agentId']);

        TaskIntake::assign($agent, $request->user()->id, $data);

        return $this->done();
    }

    public function updateStatus(UpdateTaskStatusRequest $request, Task $task): RedirectResponse
    {
        $status = TaskStatus::from($request->validated('status'));

        if ($task->status === $status) {
            return redirect()->route('home');
        }

        DB::transaction(function () use ($task, $status) {
            $agent = Agent::lockForUpdate()->findOrFail($task->agent_id);
            $wasDone = $task->status === TaskStatus::Completed;
            $isDone = $status === TaskStatus::Completed;

            $task->update([
                'status' => $status,
                'completed_at' => $isDone ? now() : null,
            ]);

            if ($wasDone !== $isDone) {
                $agent->monthly_done = max(0, $agent->monthly_done + ($isDone ? 1 : -1));
                $agent->save();
            }

            $quoted = '“'.Str::limit($task->title, 56, '…').'”';
            [$text, $kind] = match ($status) {
                TaskStatus::Completed => ["{$agent->name} completed {$quoted}", ActivityKind::Completed],
                TaskStatus::Review => ["{$agent->name} submitted {$quoted} for review", ActivityKind::Review],
                TaskStatus::InProgress => ["{$agent->name} started {$quoted}", ActivityKind::Task],
                TaskStatus::Backlog => ["{$quoted} moved back to backlog", ActivityKind::Task],
            };

            $this->log($text, $agent->department, $kind);
        });

        return $this->done();
    }

    public function run(Task $task): RedirectResponse
    {
        if (! config('workforce.ai.enabled')) {
            return back()->withErrors(['task' => 'AI runs are disabled by the workspace kill switch.']);
        }

        $agent = $task->agent;
        if ($agent->status->value !== 'active') {
            return back()->withErrors(['task' => "{$agent->name} is paused. Activate {$agent->name} before running work."]);
        }

        $run = $task->agentRuns()->create([
            'agent_id' => $agent->id,
            'status' => 'queued',
            'driver' => app(AgentOrchestrator::class)->driver(),
            'input' => $task->description,
        ]);

        RunAgentTask::dispatch($task->id, $run->id);

        return $this->done();
    }

    public function requestApproval(Request $request, Task $task): RedirectResponse
    {
        $data = $request->validate([
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $existing = Approval::where('task_id', $task->id)
            ->where('status', ApprovalStatus::Pending->value)
            ->exists();

        if ($existing) {
            return back()->withErrors(['task' => 'This task already has a pending approval request.']);
        }

        $agent = $task->agent;
        $output = $task->latestRun?->output;
        $output = is_string($output) && $output !== '' ? $output : $task->description;
        $note = trim((string) ($data['note'] ?? ''));

        $details = [
            'Task: '.$task->title,
            'Agent: '.$agent->name,
            'Draft: '.Str::limit($output, 500, '…'),
        ];
        if ($note !== '') {
            $details[] = 'Founder note: '.$note;
        }

        Approval::create([
            'id' => 'a-'.Str::lower((string) Str::ulid()),
            'requested_by_agent_id' => $task->agent_id,
            'task_id' => $task->id,
            'title' => 'Send: '.Str::limit($task->title, 72, '…'),
            'summary' => $agent->name.' prepared this draft and requests Founder approval before sending it.',
            'details' => $details,
            'category' => 'Outbound',
            'risk' => 'medium',
            'value' => null,
            'due' => 'Today',
            'created_label' => 'Just now',
            'status' => ApprovalStatus::Pending->value,
        ]);

        $this->log(
            $agent->name.' requested approval to send “'.Str::limit($task->title, 48, '…').'”',
            $agent->department,
            ActivityKind::Review,
        );

        return $this->done();
    }

    private function log(string $text, string $context, ActivityKind $kind): void
    {
        Activity::create([
            'id' => 'act-'.Str::lower((string) Str::ulid()),
            'text' => $text,
            'context' => $context,
            'kind' => $kind,
            'occurred_at' => now(),
        ]);
    }
}

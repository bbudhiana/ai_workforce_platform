<?php

namespace App\Jobs;

use App\Contracts\AgentOrchestrator;
use App\Enums\ActivityKind;
use App\Enums\RunStatus;
use App\Enums\TaskStatus;
use App\Models\Activity;
use App\Models\Agent;
use App\Models\AgentRun;
use App\Models\Task;
use App\Support\WorkforceNotifier;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

/**
 * Runs one task through the configured orchestrator and parks the draft in
 * review. External actions (send, publish, spend, deploy) stay manual and
 * require Founder approval in the Approval Center.
 */
class RunAgentTask implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 120;

    public int $tries = 3;

    public int $maxExceptions = 2;

    public function __construct(public string $taskId, public ?int $runId = null) {}

    /**
     * @return array<int, int>
     */
    public function backoff(): array
    {
        return [10, 60];
    }

    public function handle(AgentOrchestrator $orchestrator): void
    {
        if (! config('workforce.ai.enabled')) {
            return;
        }

        $task = Task::with('project')->find($this->taskId);
        if (! $task) {
            return;
        }

        $agent = Agent::find($task->agent_id)?->refresh();
        if (! $agent || $agent->status->value !== 'active') {
            return;
        }

        $run = $this->runId
            ? AgentRun::find($this->runId)
            : $task->agentRuns()->create(['agent_id' => $agent->id]);

        if (! $run || ! in_array($run->status, [RunStatus::Queued, RunStatus::Running], true)) {
            return;
        }

        $run->update([
            'status' => RunStatus::Running,
            'driver' => $orchestrator->driver(),
            'attempts' => $run->attempts + 1,
            'started_at' => now(),
            'input' => $task->description,
        ]);

        $task->update(['status' => TaskStatus::InProgress->value]);

        try {
            $result = $orchestrator->run($agent, $task);
        } catch (Throwable $exception) {
            $this->fail($run, $exception);

            return;
        }

        DB::transaction(function () use ($task, $agent, $run, $result) {
            $run->update([
                'status' => RunStatus::Succeeded,
                'output' => $result['output'],
                'model' => $result['model'] ?? null,
                'tokens_in' => $result['tokens_in'] ?? null,
                'tokens_out' => $result['tokens_out'] ?? null,
                'finished_at' => now(),
            ]);

            $task->update(['status' => TaskStatus::Review->value]);

            $this->log(
                "{$agent->name} submitted “".Str::limit($task->title, 54, '…').'” for review',
                $agent->department,
                ActivityKind::Review,
            );
        });

        WorkforceNotifier::changed();
    }

    public function failed(Throwable $exception): void
    {
        $run = $this->runId
            ? AgentRun::find($this->runId)
            : AgentRun::where('task_id', $this->taskId)->latest('id')->first();

        if ($run) {
            $this->fail($run, $exception);
        }
    }

    private function fail(AgentRun $run, Throwable $exception): void
    {
        $run->update([
            'status' => RunStatus::Failed,
            'error' => mb_substr($exception->getMessage(), 0, 1000),
            'finished_at' => now(),
        ]);

        $task = $run->task;
        $agent = $run->agent;

        if ($task && $agent) {
            $task->update(['status' => TaskStatus::Backlog->value]);
            $this->log(
                "{$agent->name} could not finish “".Str::limit($task->title, 46, '…').'”: '.mb_substr($exception->getMessage(), 0, 80),
                $agent->department,
                ActivityKind::System,
            );
        }

        WorkforceNotifier::changed();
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

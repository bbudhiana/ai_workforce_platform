<?php

namespace App\Http\Controllers;

use App\Enums\ActivityKind;
use App\Enums\WorkflowStatus;
use App\Models\Activity;
use App\Models\Workflow;
use App\Services\Automation\N8nClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;

class WorkflowController extends Controller
{
    public function toggle(Workflow $workflow): RedirectResponse
    {
        $workflow->status = $workflow->status === WorkflowStatus::Active ? WorkflowStatus::Paused : WorkflowStatus::Active;
        $workflow->save();

        $this->log(
            "Workflow “{$workflow->name}” ".($workflow->status === WorkflowStatus::Active ? 'activated' : 'paused'),
            ActivityKind::Workflow,
        );

        return $this->done();
    }

    public function run(Workflow $workflow, N8nClient $n8n): RedirectResponse
    {
        $run = $workflow->runs()->create([
            'status' => 'running',
            'trigger' => 'Manual',
            'started_at' => now(),
        ]);

        $result = $n8n->trigger($workflow, ['workflow_run_id' => $run->id]);

        $run->update([
            'status' => $result['status'],
            'n8n_execution_id' => $result['execution_id'],
            'error' => $result['error'],
            'finished_at' => now(),
        ]);

        // Simulated (n8n not configured yet) counts as a successful local run.
        $ok = $result['status'] !== 'failed';

        $workflow->update([
            'last_run_label' => 'Just now',
            'runs_today' => $workflow->runs_today + 1,
            'last_result' => $ok ? 'success' : 'failed',
        ]);

        $this->log(
            $ok
                ? "Workflow “{$workflow->name}” ran successfully"
                : "Workflow “{$workflow->name}” failed: ".($result['error'] ?? 'unknown error'),
            ActivityKind::Workflow,
        );

        if (! $ok) {
            return back()->withErrors(['workflow' => 'Workflow failed: '.($result['error'] ?? 'n8n did not accept the run.')]);
        }

        return $this->done();
    }

    private function log(string $text, ActivityKind $kind): void
    {
        Activity::create([
            'id' => 'act-'.Str::lower((string) Str::ulid()),
            'text' => $text,
            'context' => 'Automation',
            'kind' => $kind,
            'occurred_at' => now(),
        ]);
    }
}

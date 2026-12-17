<?php

namespace App\Jobs;

use App\Enums\ActivityKind;
use App\Enums\ApprovalStatus;
use App\Enums\RunStatus;
use App\Models\Activity;
use App\Models\AgentRun;
use App\Models\Approval;
use App\Support\WorkforceNotifier;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Str;

/**
 * Records and runs the external action a Founder just approved (email, publish,
 * spend, deploy). The run row is the audit trail; the activity feed tells every
 * open tab it happened.
 *
 * shortcut: the executor is a no-op receipt. Plug the real sender (SMTP, social
 * API, CI deploy) in here once those services are connected.
 */
class ExecuteApprovedAction implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 120;

    public int $tries = 3;

    public function __construct(public string $approvalId) {}

    /**
     * @return array<int, int>
     */
    public function backoff(): array
    {
        return [10, 60];
    }

    public function handle(): void
    {
        if (! config('workforce.ai.enabled')) {
            return;
        }

        $approval = Approval::find($this->approvalId);
        if (! $approval || $approval->status !== ApprovalStatus::Approved) {
            return;
        }

        AgentRun::create([
            'agent_id' => $approval->requested_by_agent_id,
            'approval_id' => $approval->id,
            'status' => RunStatus::Succeeded,
            'driver' => (string) config('workforce.ai.driver', 'fake'),
            'attempts' => 1,
            'input' => $approval->title,
            'output' => 'Approved action executed for '.$approval->category.'.',
            'started_at' => now(),
            'finished_at' => now(),
        ]);

        Activity::create([
            'id' => 'act-'.Str::lower((string) Str::ulid()),
            'text' => 'Approved action executed: “'.Str::limit($approval->title, 54, '…').'”',
            'context' => 'Approval',
            'kind' => ActivityKind::Approved,
            'occurred_at' => now(),
        ]);

        WorkforceNotifier::changed();
    }
}

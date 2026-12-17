<?php

namespace App\Jobs;

use App\Enums\ActivityKind;
use App\Enums\ApprovalStatus;
use App\Enums\ContentStatus;
use App\Enums\RunStatus;
use App\Models\Activity;
use App\Models\AgentRun;
use App\Models\Approval;
use App\Models\ContentItem;
use App\Support\WorkforceNotifier;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

/**
 * Executes the external action a Founder just approved (publish content, send
 * an outbound email) and records the run as the audit trail.
 *
 * shortcut: categories without a connected external service (campaign spend,
 * deploy, client portal) only record a succeeded run receipt; wire each service
 * in execute() once its credentials exist.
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
        $approval = Approval::with(['content.owner', 'agent'])->find($this->approvalId);
        if (! $approval || $approval->status !== ApprovalStatus::Approved) {
            return;
        }

        if (AgentRun::where('approval_id', $approval->id)->where('status', RunStatus::Succeeded)->exists()) {
            return;
        }

        $startedAt = now();
        $output = $this->execute($approval);

        AgentRun::create([
            'agent_id' => $approval->requested_by_agent_id,
            'approval_id' => $approval->id,
            'status' => RunStatus::Succeeded,
            'driver' => (string) config('workforce.ai.driver', 'fake'),
            'attempts' => max(1, $this->attempts()),
            'input' => $approval->title,
            'output' => $output,
            'started_at' => $startedAt,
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

    public function failed(Throwable $exception): void
    {
        $approval = Approval::find($this->approvalId);
        if (! $approval) {
            return;
        }

        AgentRun::create([
            'agent_id' => $approval->requested_by_agent_id,
            'approval_id' => $approval->id,
            'status' => RunStatus::Failed,
            'driver' => (string) config('workforce.ai.driver', 'fake'),
            'attempts' => max(1, $this->attempts()),
            'input' => $approval->title,
            'error' => Str::limit($exception->getMessage(), 500),
            'started_at' => now(),
            'finished_at' => now(),
        ]);

        Activity::create([
            'id' => 'act-'.Str::lower((string) Str::ulid()),
            'text' => 'Approved action failed: “'.Str::limit($approval->title, 54, '…').'”',
            'context' => 'Approval',
            'kind' => ActivityKind::System,
            'occurred_at' => now(),
        ]);

        WorkforceNotifier::changed();
    }

    private function execute(Approval $approval): string
    {
        if ($approval->content_id !== null) {
            return $this->publishContent($approval);
        }

        if (in_array(Str::lower(trim($approval->category)), ['outbound', 'email'], true)) {
            return $this->sendOutbound($approval);
        }

        return "Approved {$approval->category} action “{$approval->title}” recorded.";
    }

    private function publishContent(Approval $approval): string
    {
        $content = $approval->content;
        if (! $content instanceof ContentItem) {
            throw new RuntimeException("Linked content item {$approval->content_id} no longer exists.");
        }

        $content->update(['status' => ContentStatus::Published]);

        $owner = $content->owner->name;
        Activity::create([
            'id' => 'act-'.Str::lower((string) Str::ulid()),
            'text' => "{$owner} published “".Str::limit($content->title, 50, '…')."” on {$content->channel->value}",
            'context' => 'Marketing',
            'kind' => ActivityKind::Completed,
            'occurred_at' => now(),
        ]);

        return "Published content “{$content->title}” on {$content->channel->value}.";
    }

    private function sendOutbound(Approval $approval): string
    {
        $recipient = (string) config('workforce.founder.email');
        $details = $approval->details;
        $body = $approval->summary."\n\n".implode("\n", array_map(
            fn (string $line) => '• '.$line,
            $details,
        ));

        Mail::raw($body, function ($message) use ($approval, $recipient) {
            $message->to($recipient)->subject('Approved: '.$approval->title);
        });

        return "Sent “{$approval->title}” to {$recipient}.";
    }
}

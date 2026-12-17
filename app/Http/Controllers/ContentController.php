<?php

namespace App\Http\Controllers;

use App\Enums\ActivityKind;
use App\Enums\ApprovalStatus;
use App\Enums\ContentChannel;
use App\Enums\ContentStatus;
use App\Models\Activity;
use App\Models\Approval;
use App\Models\ContentItem;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ContentController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'channel' => ['required', Rule::enum(ContentChannel::class)],
            'day' => ['required', 'integer', 'between:1,31'],
            'format' => ['nullable', 'string', 'max:60'],
            'campaign' => ['nullable', 'string', 'max:60'],
            'excerpt' => ['nullable', 'string', 'max:1000'],
        ]);

        $item = ContentItem::create([
            'id' => 'cnt-'.Str::lower((string) Str::ulid()),
            'title' => $data['title'],
            'channel' => $data['channel'],
            'day' => $data['day'],
            'status' => ContentStatus::Draft->value,
            'owner_agent_id' => 'maya',
            'format' => trim($data['format'] ?? '') ?: 'Post',
            'campaign' => trim($data['campaign'] ?? '') ?: 'Always-on',
            'excerpt' => trim($data['excerpt'] ?? '') ?: 'Draft brief pending from Maya.',
        ]);

        $this->log('New content brief created: “'.Str::limit($item->title, 54, '…').'”', ActivityKind::Marketing);

        return $this->done();
    }

    public function updateStatus(Request $request, ContentItem $content): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::enum(ContentStatus::class)],
        ]);

        $status = ContentStatus::from($data['status']);

        if ($content->status === $status) {
            return $this->done();
        }

        if (! $content->status->canTransitionTo($status)) {
            throw ValidationException::withMessages([
                'status' => "Content cannot move from {$content->status->value} to {$status->value}.",
            ]);
        }

        $requireApproval = Setting::query()->value('require_approval');
        $requireApproval = $requireApproval === null ? true : (bool) $requireApproval;

        if ($status === ContentStatus::Published && $requireApproval && ! $this->hasApprovedApproval($content)) {
            $this->ensureApprovalRequested($content);

            throw ValidationException::withMessages([
                'status' => 'This asset needs Founder approval before it can be published.',
            ]);
        }

        if ($requireApproval && in_array($status, [ContentStatus::Review, ContentStatus::Scheduled], true)) {
            $this->ensureApprovalRequested($content);
        }

        $content->update(['status' => $status]);

        $quoted = '“'.Str::limit($content->title, 50, '…').'”';
        $owner = $content->owner->name;
        [$text, $kind] = match ($status) {
            ContentStatus::Draft => ["{$quoted} moved back to draft", ActivityKind::Task],
            ContentStatus::Review => ["{$owner} submitted {$quoted} for review", ActivityKind::Review],
            ContentStatus::Scheduled => ["{$quoted} was scheduled for {$content->channel->value}", ActivityKind::Marketing],
            ContentStatus::Published => ["{$owner} published {$quoted} on {$content->channel->value}", ActivityKind::Completed],
        };

        $this->log($text, $kind);

        return $this->done();
    }

    private function hasApprovedApproval(ContentItem $content): bool
    {
        return Approval::where('content_id', $content->id)
            ->where('status', ApprovalStatus::Approved->value)
            ->exists();
    }

    private function ensureApprovalRequested(ContentItem $content): void
    {
        $exists = Approval::where('content_id', $content->id)
            ->whereIn('status', [ApprovalStatus::Pending->value, ApprovalStatus::Approved->value])
            ->exists();

        if ($exists) {
            return;
        }

        $owner = $content->owner;

        Approval::create([
            'id' => 'a-'.Str::lower((string) Str::ulid()),
            'requested_by_agent_id' => $content->owner_agent_id,
            'content_id' => $content->id,
            'title' => 'Publish “'.Str::limit($content->title, 60, '…').'”',
            'summary' => $owner->name." requested approval to publish this asset on {$content->channel->value}.",
            'details' => [
                'Channel: '.$content->channel->value,
                'Calendar day: '.$content->day,
                'Campaign: '.$content->campaign,
                $content->excerpt,
            ],
            'category' => 'Publish',
            'risk' => 'medium',
            'value' => $content->channel->value,
            'due' => 'Today',
            'created_label' => 'Just now',
            'status' => ApprovalStatus::Pending->value,
        ]);
    }

    private function log(string $text, ActivityKind $kind): void
    {
        Activity::create([
            'id' => 'act-'.Str::lower((string) Str::ulid()),
            'text' => $text,
            'context' => 'Marketing',
            'kind' => $kind,
            'occurred_at' => now(),
        ]);
    }
}

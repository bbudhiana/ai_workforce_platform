<?php

namespace App\Support;

use App\Models\Activity;
use App\Models\Agent;
use App\Models\Approval;
use App\Models\AuditLog;
use App\Models\ContentItem;
use App\Models\Document;
use App\Models\Lead;
use App\Models\Setting;
use App\Models\Task;
use App\Models\User;
use App\Models\Workflow;

/**
 * Serializes the domain into the shape consumed by the React workforce UI.
 */
class WorkforceState
{
    /**
     * One readable line from the redacted request payload.
     *
     * @param  array<string, mixed>|null  $after
     */
    private static function summarize(?array $after): string
    {
        if (! $after) {
            return '';
        }

        return collect($after)
            ->reject(fn ($value, $key) => str_starts_with((string) $key, '_') || is_array($value))
            ->map(fn ($value, $key) => $key.'='.(is_bool($value) ? ($value ? 'true' : 'false') : (string) $value))
            ->take(4)
            ->implode(' · ');
    }

    /**
     * @return array<string, mixed>
     */
    public static function build(User $user): array
    {
        $bookmarks = $user->bookmarkedDocuments()->pluck('documents.id')->all();

        $settings = Setting::query()->first();

        return [
            'clock' => WorkforceClock::build(),
            'analytics' => WorkforceAnalytics::build(),
            'agents' => Agent::orderBy('sort_order')->get()->map(fn (Agent $agent) => [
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
            ])->all(),

            'tasks' => Task::with(['project', 'latestRun'])->orderBy('id')->get()->map(fn (Task $task) => [
                'id' => $task->id,
                'title' => $task->title,
                'description' => $task->description,
                'agentId' => $task->agent_id,
                'project' => $task->project->name,
                'status' => $task->status->value,
                'priority' => $task->priority->value,
                'due' => $task->due_at ? WorkforceClock::dayLabel($task->due_at) : $task->due,
                'dueDate' => $task->due_at?->toDateString(),
                'createdAt' => $task->created_at->format('M j'),
                'source' => $task->source,
                'ai' => $task->latestRun ? [
                    'status' => $task->latestRun->status->value,
                    'driver' => $task->latestRun->driver,
                    'model' => $task->latestRun->model,
                    'error' => $task->latestRun->error,
                    'finishedAt' => $task->latestRun->finished_at?->diffForHumans(),
                    'outputHtml' => Markdown::toHtml($task->latestRun->output),
                ] : null,
            ])->all(),

            'approvals' => Approval::orderBy('id')->get()->map(fn (Approval $approval) => [
                'id' => $approval->id,
                'title' => $approval->title,
                'summary' => $approval->summary,
                'details' => $approval->details,
                'requestedBy' => $approval->requested_by_agent_id,
                'category' => $approval->category,
                'risk' => $approval->risk->value,
                'value' => $approval->value,
                'due' => $approval->due,
                'createdAt' => $approval->created_label,
                'status' => $approval->status->value,
                'decidedAt' => $approval->decided_label,
                'decisionNote' => $approval->decision_note,
            ])->all(),

            'activities' => Activity::orderByDesc('occurred_at')->get()->map(fn (Activity $activity) => [
                'id' => $activity->id,
                'text' => $activity->text,
                'context' => $activity->context,
                'time' => $activity->occurred_at->format('H:i'),
                'kind' => $activity->kind->value,
            ])->all(),

            'workflows' => Workflow::orderBy('id')->get()->map(fn (Workflow $workflow) => [
                'id' => $workflow->id,
                'name' => $workflow->name,
                'description' => $workflow->description,
                'trigger' => $workflow->trigger,
                'nodes' => $workflow->nodes,
                'status' => $workflow->status->value,
                'lastRun' => $workflow->last_run_label,
                'runsToday' => $workflow->runs_today,
                'successRate' => $workflow->success_rate,
                'lastResult' => $workflow->last_result,
            ])->all(),

            'docs' => Document::with(['sections', 'bookmarkedBy' => fn ($query) => $query->whereKey($user->id)])
                ->orderBy('id')
                ->get()
                ->map(fn (Document $document) => [
                    'id' => $document->id,
                    'title' => $document->title,
                    'excerpt' => $document->excerpt,
                    'category' => $document->category,
                    'authorId' => $document->author_agent_id,
                    'updated' => $document->updated_label,
                    'readMinutes' => $document->read_minutes,
                    'sections' => $document->sections->map(fn ($section) => [
                        'heading' => $section->heading,
                        'body' => $section->body,
                    ])->all(),
                    'bookmarked' => in_array($document->id, $bookmarks, true),
                ])->all(),

            'leads' => Lead::orderBy('id')->get()->map(fn (Lead $lead) => [
                'id' => $lead->id,
                'company' => $lead->company,
                'contact' => $lead->contact,
                'value' => intdiv($lead->value_idr, 1_000_000),
                'stage' => $lead->stage->value,
                'source' => $lead->source,
                'ownerId' => $lead->owner_agent_id,
                'nextStep' => $lead->next_step,
                'updated' => $lead->updated_label,
            ])->all(),

            'content' => ContentItem::orderBy('id')->get()->map(fn (ContentItem $item) => [
                'id' => $item->id,
                'title' => $item->title,
                'channel' => $item->channel->value,
                'day' => $item->day,
                'status' => $item->status->value,
                'ownerId' => $item->owner_agent_id,
                'format' => $item->format,
                'campaign' => $item->campaign,
                'excerpt' => $item->excerpt,
            ])->all(),

            'integrations' => [
                'ai' => [
                    'driver' => config('workforce.ai.driver'),
                    'enabled' => (bool) config('workforce.ai.enabled'),
                    'model' => config('workforce.ai.openai.model'),
                    'ready' => config('workforce.ai.driver') === 'fake' || filled(config('workforce.ai.openai.key')),
                ],
                'n8n' => [
                    'ready' => filled(config('workforce.n8n.webhook_url')),
                    'baseUrl' => filled(config('workforce.n8n.base_url')) ? rtrim((string) config('workforce.n8n.base_url'), '/') : null,
                ],
            ],

            'auditLogs' => AuditLog::with('user')->latest('id')->limit(40)->get()->map(fn (AuditLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'actor' => $log->user_id ? $log->user->name : 'System',
                'summary' => self::summarize($log->after),
                'ip' => $log->ip,
                'at' => $log->created_at?->format('M j, H:i'),
            ])->all(),

            'settings' => [
                'workspaceName' => $settings->workspace_name ?? 'IndoEZ HQ',
                'timezone' => $settings->timezone ?? 'Asia/Jakarta (GMT+7)',
                'requireApproval' => $settings->require_approval ?? true,
                'twoFactor' => $settings->two_factor ?? false,
                'auditLog' => $settings->audit_log ?? true,
                'autoRunLowRisk' => $settings->auto_run_low_risk ?? false,
                'dailyDigest' => $settings->daily_digest ?? true,
            ],
        ];
    }
}

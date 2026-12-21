<?php

namespace App\Models;

use App\Enums\ApprovalStatus;
use App\Enums\RiskLevel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $requested_by_agent_id
 * @property string|null $content_id
 * @property string|null $task_id
 * @property string $title
 * @property string $summary
 * @property array<int, string> $details
 * @property string $category
 * @property RiskLevel $risk
 * @property string|null $value
 * @property string $due
 * @property string $created_label
 * @property ApprovalStatus $status
 * @property string|null $decided_label
 * @property string|null $decision_note
 * @property int|null $decided_by
 * @property Carbon|null $decided_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Approval extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'requested_by_agent_id', 'content_id', 'task_id', 'title', 'summary', 'details', 'category',
        'risk', 'value', 'due', 'created_label', 'status', 'decided_label',
        'decision_note', 'decided_by', 'decided_at',
    ];

    protected function casts(): array
    {
        return [
            'details' => 'array',
            'risk' => RiskLevel::class,
            'status' => ApprovalStatus::class,
            'decided_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Agent, $this> */
    public function agent(): BelongsTo
    {
        return $this->belongsTo(Agent::class, 'requested_by_agent_id');
    }

    /** @return BelongsTo<ContentItem, $this> */
    public function content(): BelongsTo
    {
        return $this->belongsTo(ContentItem::class, 'content_id');
    }

    /** @return BelongsTo<Task, $this> */
    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class, 'task_id');
    }
}

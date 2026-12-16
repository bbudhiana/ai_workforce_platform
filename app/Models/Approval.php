<?php

namespace App\Models;

use App\Enums\ApprovalStatus;
use App\Enums\RiskLevel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Approval extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'requested_by_agent_id', 'title', 'summary', 'details', 'category',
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

    public function agent(): BelongsTo
    {
        return $this->belongsTo(Agent::class, 'requested_by_agent_id');
    }
}

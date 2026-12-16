<?php

namespace App\Models;

use App\Enums\RunStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AgentRun extends Model
{
    protected $fillable = [
        'task_id', 'agent_id', 'approval_id', 'status', 'driver', 'attempts',
        'input', 'output', 'error', 'model', 'tokens_in', 'tokens_out',
        'started_at', 'finished_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => RunStatus::class,
            'attempts' => 'integer',
            'tokens_in' => 'integer',
            'tokens_out' => 'integer',
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
        ];
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    public function agent(): BelongsTo
    {
        return $this->belongsTo(Agent::class);
    }

    public function approval(): BelongsTo
    {
        return $this->belongsTo(Approval::class);
    }
}

<?php

namespace App\Models;

use App\Enums\RunStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string|null $task_id
 * @property string $agent_id
 * @property string|null $approval_id
 * @property RunStatus $status
 * @property string $driver
 * @property int $attempts
 * @property string|null $input
 * @property string|null $output
 * @property string|null $error
 * @property string|null $model
 * @property int|null $tokens_in
 * @property int|null $tokens_out
 * @property Carbon|null $started_at
 * @property Carbon|null $finished_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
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

    /** @return BelongsTo<Task, $this> */
    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    /** @return BelongsTo<Agent, $this> */
    public function agent(): BelongsTo
    {
        return $this->belongsTo(Agent::class);
    }

    /** @return BelongsTo<Approval, $this> */
    public function approval(): BelongsTo
    {
        return $this->belongsTo(Approval::class);
    }
}

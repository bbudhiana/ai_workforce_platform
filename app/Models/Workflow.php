<?php

namespace App\Models;

use App\Enums\WorkflowStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $name
 * @property string $description
 * @property string $trigger
 * @property int $nodes
 * @property WorkflowStatus $status
 * @property string $last_run_label
 * @property int $runs_today
 * @property int $success_rate
 * @property string $last_result
 * @property string|null $n8n_workflow_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Workflow extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'name', 'description', 'trigger', 'nodes', 'status',
        'last_run_label', 'runs_today', 'success_rate', 'last_result',
        'n8n_workflow_id',
    ];

    protected function casts(): array
    {
        return [
            'status' => WorkflowStatus::class,
            'nodes' => 'integer',
            'runs_today' => 'integer',
            'success_rate' => 'integer',
        ];
    }

    /** @return HasMany<WorkflowRun, $this> */
    public function runs(): HasMany
    {
        return $this->hasMany(WorkflowRun::class);
    }
}

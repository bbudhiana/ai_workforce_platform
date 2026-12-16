<?php

namespace App\Models;

use App\Enums\WorkflowStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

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

    public function runs(): HasMany
    {
        return $this->hasMany(WorkflowRun::class);
    }
}

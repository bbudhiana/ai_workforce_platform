<?php

namespace App\Models;

use App\Enums\LeadStage;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Lead extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'company', 'contact', 'value_idr', 'stage', 'source',
        'owner_agent_id', 'next_step', 'updated_label',
    ];

    protected function casts(): array
    {
        return [
            'stage' => LeadStage::class,
            'value_idr' => 'integer',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(Agent::class, 'owner_agent_id');
    }
}

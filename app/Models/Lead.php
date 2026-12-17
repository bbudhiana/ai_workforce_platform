<?php

namespace App\Models;

use App\Enums\LeadStage;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $company
 * @property string $contact
 * @property int $value_idr
 * @property LeadStage $stage
 * @property string $source
 * @property string $owner_agent_id
 * @property string $next_step
 * @property string $updated_label
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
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

    /** @return BelongsTo<Agent, $this> */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(Agent::class, 'owner_agent_id');
    }
}

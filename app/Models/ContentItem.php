<?php

namespace App\Models;

use App\Enums\ContentChannel;
use App\Enums\ContentStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $title
 * @property ContentChannel $channel
 * @property int $day
 * @property ContentStatus $status
 * @property string $owner_agent_id
 * @property string $format
 * @property string $campaign
 * @property string $excerpt
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class ContentItem extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'title', 'channel', 'day', 'status', 'owner_agent_id',
        'format', 'campaign', 'excerpt',
    ];

    protected function casts(): array
    {
        return [
            'channel' => ContentChannel::class,
            'status' => ContentStatus::class,
            'day' => 'integer',
        ];
    }

    /** @return BelongsTo<Agent, $this> */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(Agent::class, 'owner_agent_id');
    }
}

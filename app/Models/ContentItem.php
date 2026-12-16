<?php

namespace App\Models;

use App\Enums\ContentChannel;
use App\Enums\ContentStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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

    public function owner(): BelongsTo
    {
        return $this->belongsTo(Agent::class, 'owner_agent_id');
    }
}

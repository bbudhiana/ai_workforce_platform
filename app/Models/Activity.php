<?php

namespace App\Models;

use App\Enums\ActivityKind;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $text
 * @property string $context
 * @property ActivityKind $kind
 * @property Carbon $occurred_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Activity extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = ['id', 'text', 'context', 'kind', 'occurred_at'];

    protected function casts(): array
    {
        return [
            'kind' => ActivityKind::class,
            'occurred_at' => 'datetime',
        ];
    }
}

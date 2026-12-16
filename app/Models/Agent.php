<?php

namespace App\Models;

use App\Enums\AgentStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Agent extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id', 'name', 'role', 'department', 'initials', 'accent', 'status',
        'focus', 'mandate', 'monthly_done', 'monthly_target', 'success_rate',
        'autonomy', 'skills',
    ];

    protected function casts(): array
    {
        return [
            'status' => AgentStatus::class,
            'skills' => 'array',
            'monthly_done' => 'integer',
            'monthly_target' => 'integer',
            'success_rate' => 'integer',
            'autonomy' => 'integer',
        ];
    }

    public function setStatusAttribute(mixed $value): void
    {
        $this->attributes['status'] = $value instanceof AgentStatus ? $value->value : $value;
    }

    public function getStatusAttribute(mixed $value): AgentStatus
    {
        return $value instanceof AgentStatus ? $value : AgentStatus::from($value);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }
}

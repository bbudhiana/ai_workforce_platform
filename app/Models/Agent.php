<?php

namespace App\Models;

use App\Enums\AgentStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property string $name
 * @property string $role
 * @property string $department
 * @property string $initials
 * @property string $accent
 * @property AgentStatus $status
 * @property string $focus
 * @property string $mandate
 * @property int $monthly_done
 * @property int $monthly_target
 * @property int $success_rate
 * @property int $autonomy
 * @property array<int, string> $skills
 * @property int $sort_order
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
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

    /** @return HasMany<Task, $this> */
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $workspace_name
 * @property string $timezone
 * @property bool $require_approval
 * @property bool $two_factor
 * @property bool $audit_log
 * @property bool $auto_run_low_risk
 * @property bool $daily_digest
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Setting extends Model
{
    protected $fillable = [
        'workspace_name', 'timezone', 'require_approval', 'two_factor',
        'audit_log', 'auto_run_low_risk', 'daily_digest',
    ];

    protected function casts(): array
    {
        return [
            'require_approval' => 'boolean',
            'two_factor' => 'boolean',
            'audit_log' => 'boolean',
            'auto_run_low_risk' => 'boolean',
            'daily_digest' => 'boolean',
        ];
    }
}

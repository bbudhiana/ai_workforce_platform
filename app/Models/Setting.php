<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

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

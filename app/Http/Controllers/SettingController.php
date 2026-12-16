<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'workspaceName' => ['sometimes', 'string', 'max:80'],
            'timezone' => ['sometimes', 'string', 'max:60'],
            'requireApproval' => ['sometimes', 'boolean'],
            'twoFactor' => ['sometimes', 'boolean'],
            'auditLog' => ['sometimes', 'boolean'],
            'autoRunLowRisk' => ['sometimes', 'boolean'],
            'dailyDigest' => ['sometimes', 'boolean'],
        ]);

        $setting = Setting::firstOrCreate(['id' => 1], [
            'workspace_name' => 'IndoEZ HQ',
            'timezone' => 'Asia/Jakarta (GMT+7)',
        ]);

        $setting->update(collect($data)->mapWithKeys(fn ($value, $key) => [
            match ($key) {
                'workspaceName' => 'workspace_name',
                'requireApproval' => 'require_approval',
                'auditLog' => 'audit_log',
                'autoRunLowRisk' => 'auto_run_low_risk',
                'dailyDigest' => 'daily_digest',
                default => $key,
            } => $value,
        ])->all());

        return $this->done();
    }
}

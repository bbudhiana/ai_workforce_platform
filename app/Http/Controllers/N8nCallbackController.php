<?php

namespace App\Http\Controllers;

use App\Enums\ActivityKind;
use App\Models\Activity;
use App\Models\Workflow;
use App\Models\WorkflowRun;
use App\Support\WorkforceNotifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Receives completion callbacks from n8n so async workflow runs stop reporting
 * "running" forever. Requests must be signed with HMAC-SHA256 using
 * N8N_CALLBACK_SECRET (falls back to N8N_API_KEY).
 */
class N8nCallbackController extends Controller
{
    public function handle(Request $request): JsonResponse
    {
        $secret = (string) (config('workforce.n8n.callback_secret') ?: config('workforce.n8n.api_key'));

        if ($secret === '') {
            return response()->json(['error' => 'n8n callbacks are not configured.'], 503);
        }

        $signature = (string) $request->header('X-N8N-Signature', '');
        $expected = hash_hmac('sha256', $request->getContent(), $secret);

        if ($signature === '' || ! hash_equals($expected, $signature)) {
            return response()->json(['error' => 'Invalid signature.'], 401);
        }

        $data = $request->validate([
            'execution_id' => ['required', 'string', 'max:255'],
            'status' => ['required', 'in:success,failed'],
            'error' => ['nullable', 'string', 'max:1000'],
        ]);

        $run = WorkflowRun::where('n8n_execution_id', $data['execution_id'])->latest('id')->first();

        if (! $run) {
            return response()->json(['error' => 'Unknown execution.'], 404);
        }

        $run->update([
            'status' => $data['status'],
            'error' => $data['error'] ?? null,
            'finished_at' => now(),
        ]);

        $workflow = Workflow::find($run->workflow_id);
        if ($workflow) {
            $workflow->update([
                'last_run_label' => 'Just now',
                'last_result' => $data['status'] === 'success' ? 'success' : 'failed',
            ]);

            Activity::create([
                'id' => 'act-'.Str::lower((string) Str::ulid()),
                'text' => $data['status'] === 'success'
                    ? "Workflow “{$workflow->name}” finished in n8n"
                    : "Workflow “{$workflow->name}” failed in n8n: ".($data['error'] ?? 'unknown error'),
                'context' => 'Automation',
                'kind' => ActivityKind::Workflow,
                'occurred_at' => now(),
            ]);
        }

        WorkforceNotifier::changed();

        return response()->json(['ok' => true]);
    }
}

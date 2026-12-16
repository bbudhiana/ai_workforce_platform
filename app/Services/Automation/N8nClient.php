<?php

namespace App\Services\Automation;

use App\Models\Workflow;
use Illuminate\Support\Facades\Http;

/**
 * Fires n8n webhooks. Without N8N_WEBHOOK_URL the run is recorded as simulated,
 * so the workflow module stays usable before n8n is wired up.
 */
class N8nClient
{
    /**
     * @param  array<string, mixed>  $payload
     * @return array{status: string, execution_id: ?string, error: ?string}
     */
    public function trigger(Workflow $workflow, array $payload = []): array
    {
        $base = rtrim((string) config('workforce.n8n.webhook_url'), '/');

        if ($base === '') {
            return ['status' => 'simulated', 'execution_id' => null, 'error' => null];
        }

        $url = $base.'/'.($workflow->n8n_workflow_id ?: $workflow->id);

        try {
            $response = Http::withHeaders(array_filter([
                'X-N8N-API-KEY' => config('workforce.n8n.api_key'),
            ]))
                ->timeout(30)
                ->acceptJson()
                ->post($url, array_merge($payload, [
                    'workflow' => $workflow->id,
                    'name' => $workflow->name,
                ]));

            if ($response->failed()) {
                return [
                    'status' => 'failed',
                    'execution_id' => null,
                    'error' => 'n8n responded '.$response->status(),
                ];
            }

            return [
                'status' => 'success',
                'execution_id' => (string) (data_get($response->json(), 'executionId') ?? data_get($response->json(), 'id') ?? ''),
                'error' => null,
            ];
        } catch (\Throwable $exception) {
            return ['status' => 'failed', 'execution_id' => null, 'error' => mb_substr($exception->getMessage(), 0, 200)];
        }
    }
}

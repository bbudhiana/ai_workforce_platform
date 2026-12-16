<?php

namespace App\Services\Ai;

use App\Contracts\AgentOrchestrator;
use App\Models\Agent;
use App\Models\Task;

/**
 * Offline stand-in so the queue, approval, and audit flow works without an API key.
 */
class FakeOrchestrator implements AgentOrchestrator
{
    public function driver(): string
    {
        return 'fake';
    }

    public function run(Agent $agent, Task $task): array
    {
        return [
            'output' => "## Draft from {$agent->name}\n\n**Task:** {$task->title}\n\nThis is an offline sample deliverable produced by the fake engine. Configure `OPENAI_API_KEY` and set `WORKFORCE_AI_DRIVER=openai` to get real output from {$agent->role}.",
            'model' => 'fake',
            'tokens_in' => null,
            'tokens_out' => null,
        ];
    }
}

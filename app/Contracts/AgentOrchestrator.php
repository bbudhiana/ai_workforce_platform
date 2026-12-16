<?php

namespace App\Contracts;

use App\Models\Agent;
use App\Models\Task;

/**
 * The seam between the platform and whichever engine runs the agents.
 * Swap the binding in AppServiceProvider to plug OpenAI, n8n, Dots, etc.
 */
interface AgentOrchestrator
{
    /** @return string driver name recorded on the run (fake|openai) */
    public function driver(): string;

    /**
     * @return array{output: string, model: ?string, tokens_in: ?int, tokens_out: ?int}
     */
    public function run(Agent $agent, Task $task): array;
}

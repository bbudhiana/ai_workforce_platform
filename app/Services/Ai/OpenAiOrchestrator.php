<?php

namespace App\Services\Ai;

use App\Contracts\AgentOrchestrator;
use App\Models\Agent;
use App\Models\Task;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class OpenAiOrchestrator implements AgentOrchestrator
{
    public function driver(): string
    {
        return 'openai';
    }

    public function run(Agent $agent, Task $task): array
    {
        $config = config('workforce.ai.openai');

        if (blank($config['key'])) {
            throw new RuntimeException('OPENAI_API_KEY is not configured.');
        }

        $response = Http::withToken($config['key'])
            ->acceptJson()
            ->timeout((int) $config['timeout'])
            ->retry(2, 2000, fn ($exception) => $exception instanceof RequestException && in_array($exception->response->status(), [429, 500, 502, 503, 504], true), throw: false)
            ->post(rtrim($config['base_url'], '/').'/chat/completions', [
                'model' => $config['model'],
                'messages' => [
                    ['role' => 'system', 'content' => $this->systemPrompt($agent)],
                    ['role' => 'user', 'content' => $this->userPrompt($task)],
                ],
            ]);

        if ($response->failed()) {
            throw new RuntimeException('OpenAI error '.$response->status().': '.mb_substr($response->body(), 0, 300));
        }

        $output = trim((string) data_get($response->json(), 'choices.0.message.content'));

        if ($output === '') {
            throw new RuntimeException('OpenAI returned an empty response.');
        }

        return [
            'output' => $output,
            'model' => $response->json('model', $config['model']),
            'tokens_in' => $response->json('usage.prompt_tokens'),
            'tokens_out' => $response->json('usage.completion_tokens'),
        ];
    }

    private function systemPrompt(Agent $agent): string
    {
        return implode("\n\n", [
            "You are {$agent->name}, the {$agent->role} in the {$agent->department} department at IndoEZ.",
            "Mandate: {$agent->mandate}",
            'Skills: '.implode(', ', $agent->skills ?? []),
            'You are an AI Employee with a defined role, not a chatbot. Deliver concrete work, not questions, unless the brief is impossible to act on.',
            'Write in clear, confident English. Lead with the outcome. Use short Markdown sections and concrete next steps.',
            'Never claim to have sent emails, published content, spent money, or deployed anything: those actions always wait for Founder approval in the Approval Center.',
        ]);
    }

    private function userPrompt(Task $task): string
    {
        return implode("\n", [
            "Task: {$task->title}",
            "Project: {$task->project?->name}",
            "Priority: {$task->priority->value}",
            "Due: {$task->due}",
            '',
            'Brief:',
            $task->description,
        ]);
    }
}

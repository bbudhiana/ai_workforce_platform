<?php

namespace Tests\Feature;

use App\Contracts\AgentOrchestrator;
use App\Enums\RunStatus;
use App\Enums\TaskStatus;
use App\Events\WorkforceUpdated;
use App\Jobs\RunAgentTask;
use App\Models\Agent;
use App\Models\AgentRun;
use App\Models\AuditLog;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use App\Models\Workflow;
use App\Services\Ai\OpenAiOrchestrator;
use App\Support\Markdown;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class AiAndAutomationTest extends TestCase
{
    use RefreshDatabase;

    private User $founder;

    protected function setUp(): void
    {
        parent::setUp();
        $this->founder = User::factory()->create();
        $this->actingAs($this->founder);
        config(['workforce.ai.enabled' => true, 'workforce.ai.driver' => 'fake', 'workforce.n8n.webhook_url' => null]);
    }

    public function test_run_button_queues_a_job(): void
    {
        Queue::fake();
        $task = $this->task();

        $this->post("/tasks/{$task->id}/ai")->assertRedirect(route('home'));

        Queue::assertPushed(RunAgentTask::class, fn (RunAgentTask $job) => $job->taskId === $task->id);
        $this->assertDatabaseHas('agent_runs', ['task_id' => $task->id, 'status' => 'queued']);
    }

    public function test_kill_switch_blocks_runs(): void
    {
        config(['workforce.ai.enabled' => false]);
        $task = $this->task();

        $this->post("/tasks/{$task->id}/ai")->assertSessionHasErrors('task');
        $this->assertDatabaseCount('agent_runs', 0);
    }

    public function test_paused_agent_cannot_run(): void
    {
        Queue::fake();
        $task = $this->task($this->agent(['status' => 'paused']));

        $this->post("/tasks/{$task->id}/ai")->assertSessionHasErrors('task');
        Queue::assertNotPushed(RunAgentTask::class);
    }

    public function test_fake_run_moves_task_to_review_with_deliverable(): void
    {
        $task = $this->task();

        $this->post("/tasks/{$task->id}/ai");
        $this->app->call([new RunAgentTask($task->id, AgentRun::first()->id), 'handle']);

        $run = AgentRun::firstOrFail();
        $this->assertSame(RunStatus::Succeeded, $run->status);
        $this->assertStringContainsString('Dian', (string) $run->output);
        $this->assertSame(TaskStatus::Review, $task->refresh()->status);
        $this->assertDatabaseHas('activities', ['kind' => 'review']);
    }

    public function test_run_is_skipped_when_agent_paused_after_dispatch(): void
    {
        Queue::fake();
        $task = $this->task();
        $this->post("/tasks/{$task->id}/ai");

        $agent = Agent::findOrFail($task->agent_id);
        $agent->status = 'paused';
        $agent->save();

        $this->app->call([new RunAgentTask($task->id, AgentRun::first()->id), 'handle']);

        $this->assertSame(RunStatus::Queued, AgentRun::firstOrFail()->status);
        $this->assertSame(TaskStatus::Backlog, $task->refresh()->status);
    }

    public function test_failing_orchestrator_marks_run_failed_and_restores_backlog(): void
    {
        $this->app->bind(AgentOrchestrator::class, fn () => new class implements AgentOrchestrator
        {
            public function driver(): string
            {
                return 'openai';
            }

            public function run(Agent $agent, Task $task): array
            {
                throw new \RuntimeException('OpenAI error 500: upstream down');
            }
        });

        $task = $this->task();
        $this->post("/tasks/{$task->id}/ai");
        $this->app->call([new RunAgentTask($task->id, AgentRun::first()->id), 'handle']);

        $run = AgentRun::firstOrFail();
        $this->assertSame(RunStatus::Failed, $run->status);
        $this->assertStringContainsString('upstream down', (string) $run->error);
        $this->assertSame(TaskStatus::Backlog, $task->refresh()->status);
        $this->assertDatabaseHas('activities', ['kind' => 'system']);
    }

    public function test_openai_orchestrator_calls_chat_completions_and_returns_usage(): void
    {
        config(['workforce.ai.openai.key' => 'sk-test', 'workforce.ai.openai.model' => 'gpt-test']);
        Http::fake([
            'api.openai.com/v1/chat/completions' => Http::response([
                'model' => 'gpt-test-2026',
                'choices' => [['message' => ['content' => "## Result\n\n**Done.**"]]],
                'usage' => ['prompt_tokens' => 120, 'completion_tokens' => 80],
            ]),
        ]);

        $agent = $this->agent();
        $result = (new OpenAiOrchestrator)->run($agent, $task = Task::create([
            'id' => 't-1001',
            'project_id' => Project::firstOrCreate(['name' => 'Founder Requests'])->id,
            'agent_id' => $agent->id,
            'title' => 'Synthesize feasibility report',
            'description' => 'Merge findings into one brief.',
            'status' => 'backlog',
            'priority' => 'high',
            'source' => 'founder',
            'due' => 'Next week',
        ]));

        $this->assertSame('gpt-test-2026', $result['model']);
        $this->assertSame(120, $result['tokens_in']);
        $this->assertSame(80, $result['tokens_out']);
        Http::assertSent(fn ($request) => $request->hasHeader('Authorization', 'Bearer sk-test')
            && $request['model'] === 'gpt-test'
            && str_contains($request['messages'][0]['content'], 'You are Dian'));
    }

    public function test_openai_orchestrator_fails_loudly_without_key(): void
    {
        config(['workforce.ai.openai.key' => null]);

        $this->expectException(\RuntimeException::class);
        (new OpenAiOrchestrator)->run($this->agent(), $this->task());
    }

    public function test_markdown_escapes_html(): void
    {
        $html = Markdown::toHtml('## Hello <script>alert(1)</script>');

        $this->assertStringNotContainsString('<script>', $html);
        $this->assertStringContainsString('&lt;script&gt;', $html);
        $this->assertStringContainsString('md-h', $html);
    }

    public function test_n8n_webhook_is_called_when_configured(): void
    {
        config(['workforce.n8n.webhook_url' => 'http://n8n:5678/webhook-test', 'workforce.n8n.api_key' => 'k']);
        Http::fake(['n8n:5678/*' => Http::response(['executionId' => 'ex-9'])]);
        $workflow = $this->workflow();

        $this->post("/workflows/{$workflow->id}/run")->assertRedirect(route('home'));

        Http::assertSent(fn ($request) => $request->url() === 'http://n8n:5678/webhook-test/wf-1');
        $this->assertDatabaseHas('workflow_runs', ['workflow_id' => 'wf-1', 'status' => 'success', 'n8n_execution_id' => 'ex-9']);
    }

    public function test_n8n_failure_is_recorded_and_reported(): void
    {
        config(['workforce.n8n.webhook_url' => 'http://n8n:5678/webhook-test']);
        Http::fake(['n8n:5678/*' => Http::response('bad', 503)]);
        $workflow = $this->workflow();

        $this->post("/workflows/{$workflow->id}/run")->assertSessionHasErrors('workflow');

        $this->assertDatabaseHas('workflow_runs', ['workflow_id' => 'wf-1', 'status' => 'failed']);
        $this->assertSame('failed', $workflow->refresh()->last_result);
    }

    public function test_mutations_are_audited_with_redacted_secrets(): void
    {
        $task = $this->task();

        $this->patch("/tasks/{$task->id}/status", ['status' => 'in_progress', 'password' => 'hunter2']);

        $log = AuditLog::where('action', 'tasks.status')->firstOrFail();
        $this->assertSame($this->founder->id, $log->user_id);
        $this->assertSame('[redacted]', $log->after['password']);
        $this->assertSame('in_progress', $log->after['status']);
    }

    public function test_a_mutation_broadcasts_a_workspace_update(): void
    {
        Event::fake([WorkforceUpdated::class]);
        $task = $this->task();

        $this->patch("/tasks/{$task->id}/status", ['status' => 'in_progress'])->assertRedirect(route('home'));

        Event::assertDispatched(WorkforceUpdated::class);
    }

    public function test_audit_entries_point_at_the_changed_record(): void
    {
        $task = $this->task();

        $this->patch("/tasks/{$task->id}/status", ['status' => 'in_progress']);

        $log = AuditLog::where('action', 'tasks.status')->firstOrFail();
        $this->assertSame('App\\Models\\Task', $log->auditable_type);
        $this->assertSame((int) $task->id, (int) $log->auditable_id);
        $this->assertNotNull($log->ip);
    }

    public function test_security_headers_are_present(): void
    {
        $this->get('/')->assertHeader('X-Frame-Options', 'DENY')->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    private function agent(array $overrides = []): Agent
    {
        return Agent::create(array_merge([
            'id' => 'dian',
            'sort_order' => 0,
            'name' => 'Dian',
            'role' => 'CTO Assistant',
            'department' => 'Strategy',
            'initials' => 'DI',
            'accent' => '#4f8bff',
            'status' => 'active',
            'focus' => 'Synthesizing the feasibility report',
            'mandate' => 'Turns goals into plans.',
            'monthly_done' => 10,
            'monthly_target' => 12,
            'success_rate' => 94,
            'autonomy' => 85,
            'skills' => ['Planning'],
        ], $overrides));
    }

    private function task(?Agent $agent = null): Task
    {
        $agent ??= $this->agent();
        $project = Project::firstOrCreate(['name' => 'Founder Requests']);

        return Task::create([
            'id' => 't-1001',
            'project_id' => $project->id,
            'agent_id' => $agent->id,
            'title' => 'Synthesize feasibility report',
            'description' => 'Merge findings into one brief.',
            'status' => 'backlog',
            'priority' => 'high',
            'source' => 'founder',
            'due' => 'Next week',
        ]);
    }

    private function workflow(): Workflow
    {
        return Workflow::create([
            'id' => 'wf-1',
            'name' => 'Lead Intake',
            'description' => 'Captures leads.',
            'trigger' => 'Webhook',
            'nodes' => 5,
            'status' => 'active',
            'last_run_label' => '08:30',
            'runs_today' => 2,
            'success_rate' => 99,
            'last_result' => 'success',
        ]);
    }
}

<?php

namespace Tests\Feature;

use App\Jobs\ExecuteApprovedAction;
use App\Models\Agent;
use App\Models\Approval;
use App\Models\Setting;
use App\Models\User;
use App\Models\Workflow;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class BackendFeaturesTest extends TestCase
{
    use RefreshDatabase;

    private User $founder;

    protected function setUp(): void
    {
        parent::setUp();

        $this->founder = User::factory()->create();
        $this->actingAs($this->founder);
    }

    public function test_analytics_csv_is_generated_on_the_server(): void
    {
        $this->agent();

        $response = $this->get('/analytics/export');

        $response->assertOk();
        $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');
        $this->assertStringContainsString('"Agent","Role","Delivered"', $response->getContent());
        $this->assertStringContainsString('Dian', $response->getContent());
    }

    public function test_daily_digest_emails_the_founder(): void
    {
        Mail::fake();
        $this->agent();
        Setting::create(['id' => 1, 'workspace_name' => 'IndoEZ HQ', 'timezone' => 'Asia/Jakarta (GMT+7)', 'daily_digest' => true]);

        $this->artisan('workforce:digest')->assertSuccessful();

        Mail::assertSentCount(1);
    }

    public function test_daily_digest_respects_the_setting(): void
    {
        Mail::fake();
        Setting::create(['id' => 1, 'workspace_name' => 'IndoEZ HQ', 'timezone' => 'Asia/Jakarta (GMT+7)', 'daily_digest' => false]);

        $this->artisan('workforce:digest')->assertSuccessful();

        Mail::assertNothingSent();
    }

    public function test_approving_a_request_dispatches_the_execution_job(): void
    {
        Queue::fake();
        $approval = $this->approval();

        $this->patch("/approvals/{$approval->id}", ['decision' => 'approved'])
            ->assertRedirect(route('home'));

        Queue::assertPushed(ExecuteApprovedAction::class, fn ($job) => $job->approvalId === $approval->id);
    }

    public function test_approved_action_job_records_a_run_and_activity(): void
    {
        $approval = $this->approval(['status' => 'approved']);

        (new ExecuteApprovedAction($approval->id))->handle();

        $this->assertDatabaseHas('agent_runs', ['approval_id' => $approval->id, 'status' => 'succeeded']);
        $this->assertDatabaseHas('activities', ['kind' => 'approved']);
    }

    public function test_n8n_callback_is_rejected_without_a_valid_signature(): void
    {
        $this->postJson('/webhooks/n8n/callback', ['execution_id' => 'ex-1', 'status' => 'success'])
            ->assertStatus(503);
    }

    public function test_n8n_callback_updates_the_workflow_run(): void
    {
        config()->set('workforce.n8n.callback_secret', 'secret-key');

        $workflow = Workflow::create([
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

        $run = $workflow->runs()->create([
            'status' => 'running',
            'trigger' => 'Manual',
            'n8n_execution_id' => 'ex-42',
            'started_at' => now(),
        ]);

        $body = json_encode(['execution_id' => 'ex-42', 'status' => 'success']);
        $signature = hash_hmac('sha256', $body, 'secret-key');

        $this->call(
            'POST',
            '/webhooks/n8n/callback',
            [],
            [],
            [],
            ['HTTP_X-N8N-Signature' => $signature, 'CONTENT_TYPE' => 'application/json'],
            $body,
        )->assertOk();

        $this->assertSame('success', $run->refresh()->status);
        $this->assertNotNull($run->finished_at);
        $this->assertDatabaseHas('activities', ['context' => 'Automation']);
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

    private function approval(array $overrides = []): Approval
    {
        $this->agent();

        return Approval::create(array_merge([
            'id' => 'a-2001',
            'requested_by_agent_id' => 'dian',
            'title' => 'Publish feasibility report',
            'summary' => 'Dian wants to release the report.',
            'details' => ['Report includes cost estimates.'],
            'category' => 'Deliverable',
            'risk' => 'medium',
            'value' => 'Client portal',
            'due' => 'Today · 14:00',
            'created_label' => 'Today · 09:10',
            'status' => 'pending',
        ], $overrides));
    }
}

<?php

namespace Tests\Feature;

use App\Jobs\ExecuteApprovedAction;
use App\Models\Agent;
use App\Models\AgentRun;
use App\Models\Approval;
use App\Models\ContentItem;
use App\Models\Project;
use App\Models\Setting;
use App\Models\Task;
use App\Models\User;
use App\Models\Workflow;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;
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

    public function test_agent_runs_approval_id_accepts_string_approval_ids(): void
    {
        $this->assertContains(Schema::getColumnType('agent_runs', 'approval_id'), ['string', 'varchar']);

        $approval = $this->approval(['status' => 'approved']);
        (new ExecuteApprovedAction($approval->id))->handle();

        $this->assertDatabaseHas('agent_runs', ['approval_id' => $approval->id, 'status' => 'succeeded']);
    }

    public function test_approved_action_job_records_a_run_and_activity(): void
    {
        $approval = $this->approval(['status' => 'approved']);

        (new ExecuteApprovedAction($approval->id))->handle();

        $this->assertDatabaseHas('agent_runs', ['approval_id' => $approval->id, 'status' => 'succeeded']);
        $this->assertDatabaseHas('activities', ['kind' => 'approved']);
    }

    public function test_approved_action_runs_even_when_ai_is_disabled(): void
    {
        config()->set('workforce.ai.enabled', false);
        $approval = $this->approval(['status' => 'approved']);

        (new ExecuteApprovedAction($approval->id))->handle();

        $this->assertDatabaseHas('agent_runs', ['approval_id' => $approval->id, 'status' => 'succeeded']);
    }

    public function test_approved_outbound_action_sends_an_email(): void
    {
        $approval = $this->approval(['status' => 'approved', 'category' => 'Outbound']);

        (new ExecuteApprovedAction($approval->id))->handle();

        $messages = Mail::mailer()->getSymfonyTransport()->messages();
        $this->assertSame(1, $messages->count());
        $this->assertStringContainsString($approval->title, $messages->first()->getOriginalMessage()->getSubject());
        $this->assertDatabaseHas('agent_runs', ['approval_id' => $approval->id, 'status' => 'succeeded']);
    }

    public function test_approved_content_action_publishes_linked_content_once(): void
    {
        $agent = $this->agent();
        ContentItem::create([
            'id' => 'cnt-1',
            'title' => 'Launch post',
            'channel' => 'LinkedIn',
            'day' => 5,
            'status' => 'scheduled',
            'owner_agent_id' => $agent->id,
            'format' => 'Post',
            'campaign' => 'Launch',
            'excerpt' => 'Brief.',
        ]);
        $approval = $this->approval(['status' => 'approved', 'content_id' => 'cnt-1']);

        (new ExecuteApprovedAction($approval->id))->handle();
        (new ExecuteApprovedAction($approval->id))->handle();

        $this->assertSame('published', ContentItem::findOrFail('cnt-1')->status->value);
        $this->assertDatabaseHas('activities', ['kind' => 'completed', 'context' => 'Marketing']);
        $this->assertSame(1, AgentRun::where('approval_id', $approval->id)->count());
    }

    public function test_analytics_export_uses_the_selected_period(): void
    {
        $agent = $this->agent(['monthly_done' => 10, 'monthly_target' => 10]);
        $this->completedTask('t-cur', $agent, Carbon::now()->subDays(3));
        $this->completedTask('t-prev-1', $agent, Carbon::now()->subDays(40));
        $this->completedTask('t-prev-2', $agent, Carbon::now()->subDays(41));

        $current = $this->get('/analytics/export?period=current');
        $current->assertOk();
        $this->assertStringContainsString('"Dian","CTO Assistant","1","10","10","94"', $current->getContent());

        $previous = $this->get('/analytics/export?period=previous');
        $previous->assertOk();
        $this->assertStringContainsString('"Dian","CTO Assistant","2","10","20","94"', $previous->getContent());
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

    private function completedTask(string $id, Agent $agent, Carbon $completedAt): Task
    {
        $project = Project::firstOrCreate(['name' => 'Founder Requests']);

        return Task::create([
            'id' => $id,
            'project_id' => $project->id,
            'agent_id' => $agent->id,
            'title' => 'Completed '.$id,
            'description' => 'Done.',
            'status' => 'completed',
            'priority' => 'medium',
            'source' => 'founder',
            'due' => 'Jan 1',
            'completed_at' => $completedAt,
        ]);
    }

    private function approval(array $overrides = []): Approval
    {
        $agent = Agent::find('dian') ?? $this->agent();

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

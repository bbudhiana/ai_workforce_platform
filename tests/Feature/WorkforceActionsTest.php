<?php

namespace Tests\Feature;

use App\Enums\TaskPriority;
use App\Models\Agent;
use App\Models\Approval;
use App\Models\ContentItem;
use App\Models\Document;
use App\Models\Lead;
use App\Models\Project;
use App\Models\Setting;
use App\Models\Task;
use App\Models\User;
use App\Models\Workflow;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkforceActionsTest extends TestCase
{
    use RefreshDatabase;

    private User $founder;

    protected function setUp(): void
    {
        parent::setUp();

        $this->founder = User::factory()->create();
        $this->actingAs($this->founder);
    }

    public function test_agent_toggle_pauses_and_reactivates(): void
    {
        $agent = $this->agent();

        $this->patch("/agents/{$agent->id}/status")->assertRedirect(route('home'));
        $this->assertSame('paused', $agent->refresh()->status->value);

        $this->patch("/agents/{$agent->id}/status");
        $this->assertSame('active', $agent->refresh()->status->value);
        $this->assertDatabaseHas('activities', ['kind' => 'agent']);
    }

    public function test_founder_instruction_becomes_a_task(): void
    {
        $agent = $this->agent();

        $this->post("/agents/{$agent->id}/instructions", ['message' => 'Prepare the board memo for Monday.'])
            ->assertRedirect(route('home'));

        $task = Task::firstOrFail();
        $this->assertSame($agent->id, $task->agent_id);
        $this->assertSame(TaskPriority::High, $task->priority);
        $this->assertSame('Founder Requests', $task->project->name);
    }

    public function test_instruction_to_a_paused_agent_is_blocked(): void
    {
        $agent = $this->agent(['status' => 'paused']);

        $this->post("/agents/{$agent->id}/instructions", ['message' => 'Hello?'])
            ->assertSessionHasErrors('message');

        $this->assertDatabaseCount('tasks', 0);
    }

    public function test_workflow_can_be_paused_and_run(): void
    {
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

        $this->patch("/workflows/{$workflow->id}/status")->assertRedirect(route('home'));
        $this->assertSame('paused', $workflow->refresh()->status->value);

        // Without N8N_WEBHOOK_URL the run is recorded as simulated, not failed.
        $this->post("/workflows/{$workflow->id}/run")->assertRedirect(route('home'));

        $workflow->refresh();
        $this->assertSame(3, $workflow->runs_today);
        $this->assertSame('Just now', $workflow->last_run_label);
        $this->assertSame('success', $workflow->last_result);
        $this->assertDatabaseHas('workflow_runs', ['workflow_id' => 'wf-1', 'status' => 'simulated']);
        $this->assertDatabaseHas('activities', ['kind' => 'workflow']);
    }

    public function test_lead_advances_one_stage_at_a_time(): void
    {
        $lead = $this->lead();

        $this->patch("/leads/{$lead->id}/advance")->assertRedirect(route('home'));
        $this->assertSame('qualified', $lead->refresh()->stage->value);

        $lead->update(['stage' => 'won']);
        $this->patch("/leads/{$lead->id}/advance");
        $this->assertSame('won', $lead->refresh()->stage->value);
        $this->assertDatabaseHas('activities', ['kind' => 'crm']);
    }

    public function test_new_lead_is_created_with_owner(): void
    {
        $this->post('/leads', [
            'company' => 'Yayasan Baru',
            'contact' => 'Ibu Ani',
            'value' => 30,
            'source' => 'Referral',
            'ownerId' => $this->agent(['id' => 'raka'])->id,
            'nextStep' => 'Discovery call',
        ])->assertRedirect(route('home'));

        $this->assertDatabaseHas('leads', ['company' => 'Yayasan Baru', 'value_idr' => 30_000_000, 'stage' => 'new']);
    }

    public function test_content_status_change_is_logged(): void
    {
        $item = ContentItem::create([
            'id' => 'cnt-1',
            'title' => 'Launch post',
            'channel' => 'LinkedIn',
            'day' => 5,
            'status' => 'draft',
            'owner_agent_id' => $this->agent(['id' => 'maya'])->id,
            'format' => 'Post',
            'campaign' => 'Launch',
            'excerpt' => 'Brief.',
        ]);

        $this->patch("/content/{$item->id}/status", ['status' => 'review'])
            ->assertRedirect(route('home'));
        $this->assertSame('review', $item->refresh()->status->value);

        $approval = Approval::where('content_id', $item->id)->firstOrFail();
        $this->assertSame('pending', $approval->status->value);

        $this->patch("/approvals/{$approval->id}", ['decision' => 'approved'])
            ->assertRedirect(route('home'));

        $this->assertSame('published', $item->refresh()->status->value);
        $this->assertDatabaseHas('activities', ['kind' => 'completed', 'context' => 'Marketing']);
    }

    public function test_content_cannot_skip_pipeline_steps(): void
    {
        $item = ContentItem::create([
            'id' => 'cnt-1',
            'title' => 'Launch post',
            'channel' => 'LinkedIn',
            'day' => 5,
            'status' => 'draft',
            'owner_agent_id' => $this->agent(['id' => 'maya'])->id,
            'format' => 'Post',
            'campaign' => 'Launch',
            'excerpt' => 'Brief.',
        ]);

        $this->patch("/content/{$item->id}/status", ['status' => 'published'])
            ->assertSessionHasErrors('status');
        $this->patch("/content/{$item->id}/status", ['status' => 'scheduled'])
            ->assertSessionHasErrors('status');

        $this->assertSame('draft', $item->refresh()->status->value);
    }

    public function test_publishing_requires_approval_and_requests_it(): void
    {
        $item = ContentItem::create([
            'id' => 'cnt-1',
            'title' => 'Launch post',
            'channel' => 'LinkedIn',
            'day' => 5,
            'status' => 'scheduled',
            'owner_agent_id' => $this->agent(['id' => 'maya'])->id,
            'format' => 'Post',
            'campaign' => 'Launch',
            'excerpt' => 'Brief.',
        ]);

        $this->patch("/content/{$item->id}/status", ['status' => 'published'])
            ->assertSessionHasErrors('status');

        $this->assertSame('scheduled', $item->refresh()->status->value);
        $this->assertDatabaseHas('approvals', ['content_id' => 'cnt-1', 'status' => 'pending']);
    }

    public function test_publishing_is_allowed_without_approval_when_guardrail_is_off(): void
    {
        Setting::create(['id' => 1, 'workspace_name' => 'IndoEZ HQ', 'timezone' => 'Asia/Jakarta (GMT+7)', 'require_approval' => false]);

        $item = ContentItem::create([
            'id' => 'cnt-1',
            'title' => 'Launch post',
            'channel' => 'LinkedIn',
            'day' => 5,
            'status' => 'scheduled',
            'owner_agent_id' => $this->agent(['id' => 'maya'])->id,
            'format' => 'Post',
            'campaign' => 'Launch',
            'excerpt' => 'Brief.',
        ]);

        $this->patch("/content/{$item->id}/status", ['status' => 'published'])
            ->assertRedirect(route('home'));

        $this->assertSame('published', $item->refresh()->status->value);
        $this->assertDatabaseMissing('approvals', ['content_id' => 'cnt-1']);
    }

    public function test_invalid_content_status_is_rejected(): void
    {
        $item = ContentItem::create([
            'id' => 'cnt-1',
            'title' => 'Launch post',
            'channel' => 'LinkedIn',
            'day' => 5,
            'status' => 'draft',
            'owner_agent_id' => $this->agent(['id' => 'maya'])->id,
            'format' => 'Post',
            'campaign' => 'Launch',
            'excerpt' => 'Brief.',
        ]);

        $this->patch("/content/{$item->id}/status", ['status' => 'live'])
            ->assertSessionHasErrors('status');
    }

    public function test_document_is_created_with_sections(): void
    {
        $this->agent();

        $this->post('/documents', [
            'title' => 'New playbook',
            'excerpt' => 'How we run approvals.',
            'category' => 'Playbook',
            'sections' => [
                ['heading' => 'Rule', 'body' => str_repeat('word ', 400)],
            ],
        ])->assertRedirect(route('home'));

        $document = Document::firstOrFail();
        $this->assertSame(1, $document->sections()->count());
        $this->assertSame(3, $document->read_minutes);
        $this->assertDatabaseHas('activities', ['kind' => 'doc']);
    }

    public function test_bookmark_can_be_toggled(): void
    {
        $document = Document::create([
            'id' => 'doc-1',
            'title' => 'Brand voice',
            'excerpt' => 'How we sound.',
            'category' => 'Brand',
            'author_agent_id' => $this->agent()->id,
            'updated_label' => 'Jan 3',
            'read_minutes' => 6,
        ]);

        $this->patch("/documents/{$document->id}/bookmark");
        $this->assertDatabaseHas('document_bookmarks', ['user_id' => $this->founder->id, 'document_id' => 'doc-1']);

        $this->patch("/documents/{$document->id}/bookmark");
        $this->assertDatabaseMissing('document_bookmarks', ['user_id' => $this->founder->id, 'document_id' => 'doc-1']);
    }

    public function test_settings_patch_persists(): void
    {
        $this->patch('/settings/workspace', ['workspaceName' => 'IndoEZ Studio', 'requireApproval' => false])
            ->assertRedirect(route('home'));

        $settings = Setting::firstOrFail();
        $this->assertSame('IndoEZ Studio', $settings->workspace_name);
        $this->assertFalse($settings->require_approval);
    }

    public function test_task_can_request_outbound_approval(): void
    {
        $agent = $this->agent();
        $project = Project::create(['name' => 'Founder Requests', 'slug' => 'founder-requests']);
        $task = Task::create([
            'id' => 't-1',
            'project_id' => $project->id,
            'agent_id' => $agent->id,
            'title' => 'Follow up proposal SMK 4 Bandung',
            'description' => 'Draft a follow-up email.',
            'status' => 'review',
            'priority' => 'high',
            'source' => 'founder',
            'due' => 'Tomorrow',
        ]);

        $this->post("/tasks/{$task->id}/approval", ['note' => 'Isi sudah oke, boleh dikirim.'])
            ->assertRedirect(route('home'));

        $approval = Approval::firstOrFail();
        $this->assertSame('Outbound', $approval->category);
        $this->assertSame('pending', $approval->status->value);
        $this->assertSame($task->id, $approval->task_id);
        $this->assertSame($agent->id, $approval->requested_by_agent_id);
        $this->assertStringContainsString('boleh dikirim', implode(' ', $approval->details));
        $this->assertDatabaseHas('activities', ['kind' => 'review']);
    }

    public function test_task_approval_request_is_not_duplicated(): void
    {
        $agent = $this->agent();
        $project = Project::create(['name' => 'Founder Requests', 'slug' => 'founder-requests']);
        $task = Task::create([
            'id' => 't-2',
            'project_id' => $project->id,
            'agent_id' => $agent->id,
            'title' => 'Send proposal',
            'description' => 'Draft.',
            'status' => 'review',
            'priority' => 'high',
            'source' => 'founder',
            'due' => 'Today',
        ]);

        $this->post("/tasks/{$task->id}/approval", []);
        $this->post("/tasks/{$task->id}/approval", [])->assertSessionHasErrors('task');
        $this->assertCount(1, Approval::all());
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

    private function lead(): Lead
    {
        return Lead::create([
            'id' => 'lead-1',
            'company' => 'Yayasan Cendekia',
            'contact' => 'Ibu Ratna',
            'value_idr' => 48_500_000,
            'stage' => 'new',
            'source' => 'Website',
            'owner_agent_id' => $this->agent(['id' => 'raka'])->id,
            'next_step' => 'Book discovery call',
            'updated_label' => 'Today',
        ]);
    }
}

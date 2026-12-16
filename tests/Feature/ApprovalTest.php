<?php

namespace Tests\Feature;

use App\Enums\ApprovalStatus;
use App\Models\Agent;
use App\Models\Approval;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ApprovalTest extends TestCase
{
    use RefreshDatabase;

    public function test_founder_can_approve_a_pending_request(): void
    {
        $founder = User::factory()->create();
        $approval = $this->approval();

        $this->actingAs($founder)
            ->patch("/approvals/{$approval->id}", [
                'decision' => 'approved',
                'note' => 'Go ahead, keep the rollback flag on.',
            ])
            ->assertRedirect(route('home'));

        $approval->refresh();
        $this->assertSame(ApprovalStatus::Approved, $approval->status);
        $this->assertSame($founder->id, $approval->decided_by);
        $this->assertNotNull($approval->decided_at);
        $this->assertSame('Just now', $approval->decided_label);
        $this->assertSame('Go ahead, keep the rollback flag on.', $approval->decision_note);
        $this->assertDatabaseHas('activities', ['kind' => 'approved']);
    }

    public function test_founder_can_reject_a_pending_request(): void
    {
        $this->actingAs(User::factory()->create())
            ->patch("/approvals/{$this->approval()->id}", [
                'decision' => 'rejected',
                'note' => 'Legal review is required first.',
            ])
            ->assertRedirect(route('home'));

        $this->assertDatabaseHas('approvals', ['status' => 'rejected']);
        $this->assertDatabaseHas('activities', ['kind' => 'rejected']);
    }

    public function test_a_decided_request_cannot_be_decided_again(): void
    {
        $approval = $this->approval(['status' => 'approved', 'decided_at' => now()]);

        $this->actingAs(User::factory()->create())
            ->patch("/approvals/{$approval->id}", ['decision' => 'rejected'])
            ->assertSessionHasErrors('decision');

        $this->assertSame(ApprovalStatus::Approved, $approval->refresh()->status);
    }

    public function test_decision_must_be_approved_or_rejected(): void
    {
        $this->actingAs(User::factory()->create())
            ->patch("/approvals/{$this->approval()->id}", ['decision' => 'maybe'])
            ->assertSessionHasErrors('decision');
    }

    public function test_guests_cannot_decide(): void
    {
        $this->patch("/approvals/{$this->approval()->id}", ['decision' => 'approved'])
            ->assertRedirect(route('login'));
    }

    private function approval(array $overrides = []): Approval
    {
        $agent = Agent::create([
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
        ]);

        return Approval::create(array_merge([
            'id' => 'a-2001',
            'requested_by_agent_id' => $agent->id,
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

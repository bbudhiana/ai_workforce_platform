<?php

namespace Tests\Feature;

use App\Enums\TaskStatus;
use App\Models\Agent;
use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class WorkforceTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login(): void
    {
        $this->get('/')->assertRedirect(route('login'));
    }

    public function test_authenticated_founder_sees_database_state(): void
    {
        $this->agent();

        $this->actingAs(User::factory()->create())
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('workforce')
                ->has('workforce.agents', 1)
                ->where('workforce.agents.0.id', 'dian')
                ->has('workforce.tasks', 0)
            );
    }

    public function test_founder_can_assign_a_task(): void
    {
        $agent = $this->agent();

        $this->actingAs(User::factory()->create())
            ->post('/tasks', [
                'title' => 'Draft proposal for school pilot',
                'description' => 'One page.',
                'agentId' => $agent->id,
                'project' => 'Founder Requests',
                'priority' => 'high',
                'due' => 'Next week',
                'status' => 'backlog',
                'source' => 'founder',
            ])
            ->assertRedirect(route('home'));

        $task = Task::firstOrFail();
        $this->assertSame('Draft proposal for school pilot', $task->title);
        $this->assertSame(TaskStatus::Backlog, $task->status);
        $this->assertDatabaseHas('activities', ['kind' => 'task']);
    }

    public function test_task_cannot_be_assigned_to_a_paused_agent(): void
    {
        $agent = $this->agent(['status' => 'paused']);

        $this->actingAs(User::factory()->create())
            ->post('/tasks', [
                'title' => 'Should be blocked',
                'agentId' => $agent->id,
                'priority' => 'medium',
            ])
            ->assertSessionHasErrors('agentId');

        $this->assertDatabaseCount('tasks', 0);
    }

    public function test_home_ships_a_server_driven_clock_and_analytics(): void
    {
        $this->agent();

        $this->actingAs(User::factory()->create())
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('workforce')
                ->has('workforce.clock.iso')
                ->has('workforce.clock.monthLabel')
                ->has('workforce.analytics.current.tasks')
                ->has('workforce.analytics.previous.weekly')
                ->has('workforce.analytics.agents')
            );
    }

    public function test_iso_due_date_is_stored_as_a_timestamp(): void
    {
        $agent = $this->agent();

        $this->actingAs(User::factory()->create())
            ->post('/tasks', [
                'title' => 'Ship the readiness report',
                'agentId' => $agent->id,
                'priority' => 'high',
                'due' => '2030-03-04',
            ])
            ->assertRedirect(route('home'));

        $task = Task::firstOrFail();
        $this->assertNotNull($task->due_at);
        $this->assertSame('2030-03-04', $task->due_at->timezone(config('workforce.timezone'))->toDateString());
    }

    public function test_completing_a_task_records_completion_and_delivery(): void
    {
        $agent = $this->agent(['monthly_done' => 10]);
        $task = $this->task($agent);

        $this->actingAs(User::factory()->create())
            ->patch("/tasks/{$task->id}/status", ['status' => 'in_progress'])
            ->assertRedirect(route('home'));
        $this->actingAs(User::factory()->create())
            ->patch("/tasks/{$task->id}/status", ['status' => 'review'])
            ->assertRedirect(route('home'));
        $this->actingAs(User::factory()->create())
            ->patch("/tasks/{$task->id}/status", ['status' => 'completed'])
            ->assertRedirect(route('home'));

        $task->refresh();
        $this->assertSame(TaskStatus::Completed, $task->status);
        $this->assertNotNull($task->completed_at);
        $this->assertSame(11, $agent->refresh()->monthly_done);
        $this->assertDatabaseHas('activities', ['kind' => 'completed']);
    }

    public function test_invalid_task_transition_is_rejected(): void
    {
        $agent = $this->agent();
        $task = $this->task($agent, ['status' => 'completed', 'completed_at' => now()]);

        $this->actingAs(User::factory()->create())
            ->patch("/tasks/{$task->id}/status", ['status' => 'backlog'])
            ->assertSessionHasErrors('status');

        $this->assertSame(TaskStatus::Completed, $task->refresh()->status);
    }

    public function test_completing_a_task_twice_does_not_double_count(): void
    {
        $agent = $this->agent(['monthly_done' => 10]);
        $task = $this->task($agent, ['status' => 'completed', 'completed_at' => now()]);

        $this->actingAs(User::factory()->create())
            ->patch("/tasks/{$task->id}/status", ['status' => 'completed'])
            ->assertRedirect(route('home'));

        $this->assertSame(10, $agent->refresh()->monthly_done);
    }

    public function test_reopening_a_completed_task_removes_the_delivery(): void
    {
        $agent = $this->agent(['monthly_done' => 10]);
        $task = $this->task($agent, ['status' => 'completed', 'completed_at' => now()]);

        $this->actingAs(User::factory()->create())
            ->patch("/tasks/{$task->id}/status", ['status' => 'in_progress'])
            ->assertRedirect(route('home'));

        $this->assertSame(9, $agent->refresh()->monthly_done);
        $this->assertNull($task->refresh()->completed_at);
    }

    public function test_invalid_task_status_is_rejected(): void
    {
        $agent = $this->agent();
        $task = $this->task($agent);

        $this->actingAs(User::factory()->create())
            ->patch("/tasks/{$task->id}/status", ['status' => 'shipped'])
            ->assertSessionHasErrors('status');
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

    private function task(Agent $agent, array $overrides = []): Task
    {
        $project = Project::firstOrCreate(['name' => 'Founder Requests']);

        return Task::create(array_merge([
            'id' => 't-1001',
            'project_id' => $project->id,
            'agent_id' => $agent->id,
            'title' => 'Draft report',
            'description' => 'Description',
            'status' => 'backlog',
            'priority' => 'medium',
            'source' => 'founder',
            'due' => 'Next week',
        ], $overrides));
    }
}

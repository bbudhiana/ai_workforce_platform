<?php

namespace App\Http\Controllers;

use App\Enums\ActivityKind;
use App\Enums\AgentStatus;
use App\Models\Activity;
use App\Models\Agent;
use App\Support\TaskIntake;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AgentController extends Controller
{
    public function toggle(Agent $agent): RedirectResponse
    {
        $agent->status = $agent->status === AgentStatus::Active ? AgentStatus::Paused : AgentStatus::Active;
        $agent->save();

        $this->log(
            "{$agent->name} was ".($agent->status === AgentStatus::Active ? 'activated' : 'paused').' by the Founder',
            $agent->department,
            ActivityKind::Agent,
        );

        return $this->done();
    }

    public function instruct(Request $request, Agent $agent): RedirectResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string', 'max:2000'],
        ]);

        if ($agent->status === AgentStatus::Paused) {
            return back()->withErrors(['message' => "{$agent->name} is paused. Activate {$agent->name} before sending new work."]);
        }

        TaskIntake::assign($agent, $request->user()->id, [
            'title' => Str::limit(trim(preg_replace('/\s+/', ' ', $data['message'])), 84, '…'),
            'description' => "Founder instruction sent directly to {$agent->name}: “{$data['message']}”",
            'priority' => 'high',
            'due' => 'Next week',
        ]);

        return $this->done();
    }

    private function log(string $text, string $context, ActivityKind $kind): void
    {
        Activity::create([
            'id' => 'act-'.Str::lower((string) Str::ulid()),
            'text' => $text,
            'context' => $context,
            'kind' => $kind,
            'occurred_at' => now(),
        ]);
    }
}

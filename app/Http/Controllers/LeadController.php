<?php

namespace App\Http\Controllers;

use App\Enums\ActivityKind;
use App\Enums\LeadStage;
use App\Models\Activity;
use App\Models\Lead;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class LeadController extends Controller
{
    /** @var array<string, string> */
    private const LABELS = [
        'new' => 'New Lead',
        'qualified' => 'Qualified',
        'proposal' => 'Proposal',
        'negotiation' => 'Negotiation',
        'won' => 'Won',
    ];

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'company' => ['required', 'string', 'max:120'],
            'contact' => ['nullable', 'string', 'max:120'],
            'value' => ['required', 'integer', 'min:0', 'max:1000000'],
            'source' => ['nullable', 'string', 'max:60'],
            'ownerId' => ['required', Rule::exists('agents', 'id')],
            'nextStep' => ['nullable', 'string', 'max:120'],
        ]);

        $lead = Lead::create([
            'id' => 'lead-'.Str::lower((string) Str::ulid()),
            'company' => $data['company'],
            'contact' => trim($data['contact'] ?? '') ?: 'Contact not set',
            'value_idr' => $data['value'] * 1_000_000,
            'stage' => LeadStage::New->value,
            'source' => trim($data['source'] ?? '') ?: 'Founder',
            'owner_agent_id' => $data['ownerId'],
            'next_step' => trim($data['nextStep'] ?? '') ?: 'Schedule discovery call',
            'updated_label' => 'Today',
        ]);

        $this->log("{$lead->owner->name} added a new lead: {$lead->company} · ".$this->rp($lead));
        $lead->refresh();

        return $this->done();
    }

    public function advance(Lead $lead): RedirectResponse
    {
        $stages = LeadStage::cases();
        $index = array_search($lead->stage, $stages, true);

        if ($index === false || $index >= count($stages) - 1) {
            return $this->done();
        }

        $stage = $stages[$index + 1];
        $lead->update(['stage' => $stage, 'updated_label' => 'Today']);

        $this->log($stage === LeadStage::Won
            ? "Deal won: {$lead->company} · ".$this->rp($lead)
            : "{$lead->owner->name} advanced {$lead->company} to ".self::LABELS[$stage->value]);

        return $this->done();
    }

    private function rp(Lead $lead): string
    {
        $millions = $lead->value_idr / 1_000_000;

        return 'Rp '.rtrim(rtrim(number_format($millions, 1, ',', '.'), '0'), ',').' jt';
    }

    private function log(string $text): void
    {
        Activity::create([
            'id' => 'act-'.Str::lower((string) Str::ulid()),
            'text' => $text,
            'context' => 'Business',
            'kind' => ActivityKind::Crm,
            'occurred_at' => now(),
        ]);
    }
}

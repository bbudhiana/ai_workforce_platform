<?php

namespace App\Http\Controllers;

use App\Enums\ActivityKind;
use App\Enums\ApprovalStatus;
use App\Http\Requests\DecideApprovalRequest;
use App\Jobs\ExecuteApprovedAction;
use App\Models\Activity;
use App\Models\Approval;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ApprovalController extends Controller
{
    public function decide(DecideApprovalRequest $request, Approval $approval): RedirectResponse
    {
        $decision = ApprovalStatus::from($request->validated('decision'));
        $approved = $decision === ApprovalStatus::Approved;

        DB::transaction(function () use ($request, $approval, $decision, $approved) {
            $approval->update([
                'status' => $decision,
                'decided_label' => 'Just now',
                'decision_note' => $request->validated('note'),
                'decided_by' => $request->user()->id,
                'decided_at' => now(),
            ]);

            $agent = $approval->agent;

            Activity::create([
                'id' => 'act-'.Str::lower((string) Str::ulid()),
                'text' => ($agent?->name ?? 'Agent').'’s request was '.($approved ? 'approved' : 'rejected')
                    .': “'.Str::limit($approval->title, 54, '…').'”',
                'context' => 'Approval',
                'kind' => $approved ? ActivityKind::Approved : ActivityKind::Rejected,
                'occurred_at' => now(),
            ]);
        });

        if ($approved) {
            ExecuteApprovedAction::dispatch($approval->id);
        }

        return $this->done();
    }
}

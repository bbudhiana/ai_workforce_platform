<?php

namespace App\Console\Commands;

use App\Enums\TaskStatus;
use App\Mail\DailyDigest;
use App\Models\Agent;
use App\Models\Approval;
use App\Models\Setting;
use App\Models\Task;
use App\Support\WorkforceClock;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;

class SendDailyDigest extends Command
{
    protected $signature = 'workforce:digest';

    protected $description = 'Email the Founder one summary of progress, risks, and pending decisions.';

    public function handle(): int
    {
        if (! config('workforce.ai.enabled')) {
            $this->warn('Workforce digest skipped: the workspace is disabled.');

            return self::SUCCESS;
        }

        $settings = Setting::query()->first();
        if ($settings && $settings->daily_digest === false) {
            $this->info('Daily digest is turned off in workspace settings.');

            return self::SUCCESS;
        }

        $tz = WorkforceClock::zone();
        $since = Carbon::now($tz)->subDay();

        $delivered = Task::where('status', TaskStatus::Completed)
            ->where('completed_at', '>=', $since->copy()->utc())
            ->count();

        $pending = Approval::where('status', 'pending')->orderBy('id')->get();
        $activeAgents = Agent::where('status', 'active')->count();

        $lines = [
            'IndoEZ AI Workforce - Daily digest',
            'Workspace: '.($settings->workspace_name ?? 'IndoEZ HQ'),
            'Date: '.Carbon::now($tz)->format('l, j F Y H:i').' ('.$tz.')',
            '',
            "Active agents: {$activeAgents}",
            "Tasks completed in the last 24h: {$delivered}",
            'Decisions waiting for you: '.$pending->count(),
        ];

        if ($pending->isNotEmpty()) {
            $lines[] = '';
            $lines[] = 'Pending approvals:';
            foreach ($pending as $approval) {
                $lines[] = ' · '.$approval->title.' (due '.$approval->due.', '.$approval->risk->value.' risk)';
            }
        }

        $recipient = config('workforce.founder.email');

        Mail::to($recipient)->send(new DailyDigest($lines));

        $this->info('Digest sent to '.$recipient.'.');

        return self::SUCCESS;
    }
}

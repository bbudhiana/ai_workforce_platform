<?php

namespace Database\Seeders;

use App\Models\Activity;
use App\Models\Agent;
use App\Models\Approval;
use App\Models\ContentItem;
use App\Models\Document;
use App\Models\DocumentSection;
use App\Models\Lead;
use App\Models\Project;
use App\Models\Setting;
use App\Models\Task;
use App\Models\User;
use App\Models\Workflow;
use Carbon\CarbonInterface;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class WorkforceSeeder extends Seeder
{
    /**
     * Load the demo dataset that mirrors the original prototype.
     */
    public function run(): void
    {
        DB::transaction(function () {
            $today = Carbon::parse(config('workforce.demo_date'), 'Asia/Jakarta')->startOfDay();
            $founder = User::where('email', config('workforce.founder.email'))->first();

            $this->seedAgents();
            $this->seedProjectsAndTasks($today, $founder?->id);
            $this->seedApprovals($today, $founder?->id);
            $this->seedWorkflows();
            $this->seedDocuments($founder?->id);
            $this->seedLeads();
            $this->seedContent();
            // Feed entries use the real day so live actions stay above the demo history.
            $this->seedActivities(Carbon::now()->startOfDay());

            Setting::updateOrCreate(['id' => 1], [
                'workspace_name' => 'IndoEZ HQ',
                'timezone' => 'Asia/Jakarta (GMT+7)',
                'require_approval' => true,
                'two_factor' => true,
                'audit_log' => true,
                'auto_run_low_risk' => false,
                'daily_digest' => true,
            ]);
        });
    }

    private function seedAgents(): void
    {
        $agents = [
            ['dian', 'Dian', 'CTO Assistant', 'Strategy', 'DI', '#4f8bff', 'Synthesizing the AI education feasibility report', 'Turns Founder goals into plans, delegates work to the right specialist, and merges the output into one decision-ready brief.', 10, 12, 94, 85, ['Planning', 'Architecture review', 'Delegation', 'Synthesis']],
            ['arka', 'Arka', 'Software Engineer', 'Engineering', 'AR', '#22d3ee', 'Estimating build architecture and cost', 'Designs technical approaches, estimates effort, builds internal tools, and flags delivery risk before code is written.', 6, 8, 96, 70, ['System design', 'Full-stack', 'QA', 'Cost estimation']],
            ['nara', 'Nara', 'AI Researcher', 'Research', 'NA', '#9b8cff', 'Monitoring AI policy signals for schools', 'Scans markets, competitors, and technologies, then separates strong evidence from noise with sources attached.', 5, 7, 97, 75, ['Market research', 'Source review', 'Synthesis', 'Trend scanning']],
            ['raka', 'Raka', 'Business Development', 'Business', 'RA', '#f5b759', 'Preparing outbound sequence for school principals', 'Qualifies leads, shapes proposals, moves the pipeline, and keeps every commitment logged in the CRM.', 5, 9, 91, 65, ['Lead qualification', 'Proposals', 'Negotiation', 'CRM hygiene']],
            ['maya', 'Maya', 'Marketing Agent', 'Marketing', 'MA', '#ff7fa2', 'Shaping the launch narrative and content calendar', 'Turns expertise into campaigns, protects the IndoEZ voice, and coordinates every asset from draft to publish.', 8, 11, 93, 60, ['Copywriting', 'Campaigns', 'Brand voice', 'Content ops']],
        ];

        foreach ($agents as $index => [$id, $name, $role, $department, $initials, $accent, $focus, $mandate, $done, $target, $success, $autonomy, $skills]) {
            Agent::updateOrCreate(['id' => $id], [
                'sort_order' => $index,
                'name' => $name,
                'role' => $role,
                'department' => $department,
                'initials' => $initials,
                'accent' => $accent,
                'status' => 'active',
                'focus' => $focus,
                'mandate' => $mandate,
                'monthly_done' => $done,
                'monthly_target' => $target,
                'success_rate' => $success,
                'autonomy' => $autonomy,
                'skills' => $skills,
            ]);
        }
    }

    private function seedProjectsAndTasks(Carbon $today, ?int $founderId): void
    {
        $projects = [];
        foreach (['Founder Requests', 'AI Education Feasibility', 'Q1 Growth Engine', 'Platform Foundations'] as $name) {
            $projects[$name] = Project::updateOrCreate(['name' => $name], ['status' => 'active'])->id;
        }

        $tasks = [
            ['t-1001', 'Synthesize feasibility report for AI automation in education', 'Merge Nara, Raka, Arka, and Maya’s findings into one feasibility report with business case, technical recommendation, and a 90-day roadmap.', 'dian', 'AI Education Feasibility', 'in_progress', 'high', 'Jan 18', 1, 'founder', null],
            ['t-1002', 'Analyze demand for AI automation in schools', 'Size the addressable market across K-12 and vocational schools, interview notes included.', 'nara', 'AI Education Feasibility', 'completed', 'high', 'Jan 8', 3, 'agent', 3],
            ['t-1003', 'Map competitor pricing and positioning', 'Compare five AI automation vendors serving education and identify whitespace for IndoEZ.', 'raka', 'AI Education Feasibility', 'completed', 'high', 'Jan 9', 3, 'agent', 3],
            ['t-1004', 'Estimate architecture, timeline, and build cost', 'Propose a modular architecture for a school operations suite, with a phased delivery estimate for the first release.', 'arka', 'AI Education Feasibility', 'review', 'high', 'Jan 12', 3, 'agent', null],
            ['t-1005', 'Draft positioning brief for AI automation', 'Define the core promise, proof points, and message hierarchy for school leaders.', 'maya', 'AI Education Feasibility', 'review', 'medium', 'Jan 10', 3, 'agent', null],
            ['t-1006', 'Prepare outbound sequence for school principals', 'Write a three-touch email sequence and a one-page assessment offer for qualified school leads.', 'raka', 'Q1 Growth Engine', 'backlog', 'high', 'Jan 16', 2, 'agent', null],
            ['t-1007', 'Build AI readiness assessment prototype', 'Ship a clickable internal prototype that turns a 10-question survey into a scored readiness summary.', 'arka', 'Platform Foundations', 'backlog', 'medium', 'Jan 29', 2, 'agent', null],
            ['t-1008', 'Summarize AI policy landscape for schools', 'Track new Indonesian guidance on AI use in education and summarize implications for product copy.', 'nara', 'Platform Foundations', 'backlog', 'low', 'Jan 22', 1, 'agent', null],
            ['t-1009', 'Draft 4-week LinkedIn content calendar', 'Plan themes, formats, and calls to action for January and February around the AI Workforce launch.', 'maya', 'Q1 Growth Engine', 'backlog', 'medium', 'Jan 15', 1, 'agent', null],
            ['t-1010', 'Prepare weekly Founder briefing template', 'Design a one-page Monday briefing covering progress, risks, decisions needed, and cost to date.', 'dian', 'Platform Foundations', 'backlog', 'medium', 'Jan 25', 1, 'agent', null],
        ];

        foreach ($tasks as [$id, $title, $description, $agentId, $project, $status, $priority, $due, $daysAgo, $source, $completedDaysAgo]) {
            $createdAt = $today->copy()->subDays($daysAgo)->setTime(9, 0);
            $dueAt = $today->copy()->setDay((int) substr($due, 4))->setTime(17, 0)->utc();

            Task::updateOrCreate(['id' => $id], [
                'project_id' => $projects[$project],
                'agent_id' => $agentId,
                'created_by' => $source === 'founder' ? $founderId : null,
                'title' => $title,
                'description' => $description,
                'status' => $status,
                'priority' => $priority,
                'source' => $source,
                'due' => $due,
                'due_at' => $dueAt,
                'completed_at' => $completedDaysAgo === null ? null : $today->copy()->subDays($completedDaysAgo)->setTime(16, 0),
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);
        }
    }

    private function seedApprovals(Carbon $today, ?int $founderId): void
    {
        $approvals = [
            ['a-2001', 'Publish feasibility report to client portal', 'Dian wants to release the 18-page AI automation feasibility report to Yayasan Cendekia Mandiri ahead of Thursday’s board meeting.', ['Report includes cost estimates and a phased 90-day roadmap.', 'Two client names appear as case study references; both gave written consent.', 'Publishing makes the document visible to five client stakeholders.'], 'dian', 'Deliverable', 'medium', 'Client: Yayasan Cendekia Mandiri', 'Today · 14:00', 'Today · 09:10', 'pending', null, null, null],
            ['a-2002', 'Send proposal to SMK Negeri 4 Bandung', 'Raka requests approval to send a Rp 48,5 jt pilot proposal for an AI readiness assessment and teacher enablement program.', ['Scope: readiness assessment, 2 workshops, and a 6-week implementation pilot.', 'Payment terms: 40% on signature, 60% on handover.', 'First external commitment from the new outbound sequence.'], 'raka', 'Outbound', 'high', 'Rp 48,5 jt', 'Today · 16:00', 'Today · 08:35', 'pending', null, null, null],
            ['a-2003', 'Launch LinkedIn campaign: AI for School Leaders', 'Maya is ready to launch a four-week paid campaign with a Rp 12 jt budget targeting principals and foundation directors.', ['Budget: Rp 3 jt per week for four weeks.', 'Creative set: 3 carousels, 2 founder posts, and 1 lead magnet.', 'All leads route to Raka through the Lead Intake workflow.'], 'maya', 'Campaign', 'medium', 'Rp 12 jt', 'Tomorrow · 10:00', 'Today · 08:05', 'pending', null, null, null],
            ['a-2004', 'Release billing module v1.2 to staging', 'Arka promoted the billing module to staging for internal QA.', ['Staging only. Production release requires a separate approval.'], 'arka', 'Engineering', 'low', 'Staging environment', 'Yesterday · 17:00', 'Yesterday · 16:20', 'approved', 'Yesterday · 17:40', 'Approved. Keep the rollback flag on until QA signs off.', $today->copy()->subDay()->setTime(17, 40)],
            ['a-2005', 'Publish pricing page without legal review', 'Maya proposed publishing the new pricing page before legal review.', ['New enterprise tier wording still needs legal sign-off.'], 'maya', 'Brand', 'high', 'Public website', 'Dec 30 · 12:00', 'Dec 30 · 09:30', 'rejected', 'Dec 30 · 11:15', 'Rejected. Legal review is required before publishing pricing.', Carbon::parse('2026-12-30 11:15', 'Asia/Jakarta')],
        ];

        foreach ($approvals as [$id, $title, $summary, $details, $agentId, $category, $risk, $value, $due, $createdLabel, $status, $decidedLabel, $note, $decidedAt]) {
            Approval::updateOrCreate(['id' => $id], [
                'requested_by_agent_id' => $agentId,
                'title' => $title,
                'summary' => $summary,
                'details' => $details,
                'category' => $category,
                'risk' => $risk,
                'value' => $value,
                'due' => $due,
                'created_label' => $createdLabel,
                'status' => $status,
                'decided_label' => $decidedLabel,
                'decision_note' => $note,
                'decided_by' => $status === 'pending' ? null : $founderId,
                'decided_at' => $decidedAt,
            ]);
        }
    }

    private function seedWorkflows(): void
    {
        $workflows = [
            ['wf-1', 'Lead Intake → CRM Enrichment', 'Captures website and LinkedIn leads, enriches the company profile, and assigns the right owner in the CRM.', 'Webhook · Website form', 5, 'active', '08:30', 12, 99, 'success'],
            ['wf-2', 'Research Digest → Knowledge Hub', 'Summarizes Nara’s weekly research scan and files the highlights in the Knowledge Hub for the team.', 'Schedule · Mon 08:00', 4, 'active', 'Mon 08:00', 1, 96, 'success'],
            ['wf-3', 'Content Draft → Approval Queue', 'Routes finished Maya drafts to the Founder approval queue with the asset, channel, and planned publish date attached.', 'Manual · Maya', 4, 'active', '09:20', 3, 100, 'success'],
            ['wf-4', 'Proposal Generator', 'Assembles a tailored proposal from CRM opportunity data, service catalogue, and past winning proposals.', 'Manual · Raka', 6, 'paused', 'Dec 28', 0, 92, 'idle'],
            ['wf-5', 'Client Onboarding Checklist', 'Creates the workspace, kickoff checklist, and welcome pack whenever a deal moves to Won.', 'CRM stage · Won', 7, 'active', 'Yesterday', 2, 98, 'success'],
            ['wf-6', 'Agent Standup Summary', 'Collects overnight progress from all five agents and posts a concise standup brief for Dian and the Founder.', 'Schedule · Daily 07:30', 5, 'paused', 'Dec 31', 0, 95, 'idle'],
        ];

        foreach ($workflows as [$id, $name, $description, $trigger, $nodes, $status, $lastRun, $runsToday, $successRate, $lastResult]) {
            Workflow::updateOrCreate(['id' => $id], [
                'name' => $name,
                'description' => $description,
                'trigger' => $trigger,
                'nodes' => $nodes,
                'status' => $status,
                'last_run_label' => $lastRun,
                'runs_today' => $runsToday,
                'success_rate' => $successRate,
                'last_result' => $lastResult,
            ]);
        }
    }

    private function seedDocuments(?int $founderId): void
    {
        $docs = [
            ['doc-1', 'IndoEZ Brand Voice & Visual Identity', 'How IndoEZ sounds and looks: confident, practical, optimistic, and always focused on momentum.', 'Brand', 'maya', 'Jan 3', 6, true, [
                ['Voice', 'Write like a sharp operator, not a brochure. Lead with the outcome, use short sentences, and replace hype with a concrete proof point. “Build Smarter. Grow Faster.” is a promise about momentum, so every sentence should move the reader forward.'],
                ['Visual foundations', 'Navy is the room. Electric Blue is the decision. Cyan is the signal that something is alive. Keep interfaces calm and spacious, then use luminous accents only where the Founder needs to focus: live status, primary actions, and system feedback.'],
                ['Words we use', 'Use “AI Employee”, “Founder”, “assign”, “review”, “approve”, and “deliverable”. Avoid anthropomorphic language that hides accountability. An agent is a capable teammate with a defined role, not a magic trick.'],
            ]],
            ['doc-2', 'How Dian Delegates Work to the Team', 'The operating pattern behind every Founder instruction: plan, route, merge, and escalate.', 'Playbook', 'dian', 'Jan 2', 5, false, [
                ['From goal to plan', 'Dian restates the Founder’s outcome in one sentence, lists the deliverables, and flags every assumption. If the brief is ambiguous, Dian asks one focused question before assigning work.'],
                ['Routing rules', 'Research goes to Nara, market and competitor work to Raka, architecture and delivery estimates to Arka, and narrative or campaign work to Maya. Dian owns the final synthesis and never forwards raw output without context.'],
                ['Escalation', 'Anything that spends money, contacts a client, publishes externally, or changes production needs Founder approval. Dian packages the decision with options, trade-offs, and a recommendation.'],
            ]],
            ['doc-3', 'Client Discovery Call Framework', 'A 30-minute structure Raka uses to qualify school and foundation opportunities.', 'Business', 'raka', 'Dec 28', 7, false, [
                ['Before the call', 'Review the enriched CRM record, identify the likely operational bottleneck, and prepare one relevant case study. Every call starts with a hypothesis, not a blank page.'],
                ['The 30-minute agenda', 'Minutes 0–5: context and goals. Minutes 5–15: current workflow and pain. Minutes 15–22: quantified impact. Minutes 22–27: fit and next step. Minutes 27–30: confirm owner and date for the follow-up.'],
                ['After the call', 'Log notes, stage, deal value, and next step in the CRM within one hour. If a proposal is requested, create a task and route it to Dian for review before anything is sent.'],
            ]],
            ['doc-4', 'AI Education Feasibility — Research Notes', 'Working notes from Nara on demand signals, budget cycles, and adoption barriers in Indonesian schools.', 'Research', 'nara', 'Jan 4', 8, true, [
                ['Demand signals', 'School leaders are most interested in three outcomes: reducing administrative load, improving reporting quality, and giving teachers practical AI training. Vocational schools show the strongest willingness to run a paid pilot.'],
                ['Budget and timing', 'Foundation-run school groups can move faster than individual public schools. Budget planning clusters around May–July, while grant-funded programs often need proposals by February.'],
                ['Adoption barriers', 'The biggest risks are data privacy concerns and teacher confidence. A transparent approval log and a short enablement program reduce both concerns more effectively than feature comparisons.'],
            ]],
            ['doc-5', 'Approval Policy: What Needs Founder Sign-off', 'The boundary between autonomous execution and decisions that stay with the Founder.', 'Playbook', 'dian', 'Dec 20', 4, false, [
                ['Always requires approval', 'Any external message to a client or prospect, public publishing, spend above Rp 1 jt, production deployment, pricing changes, and new legal commitments.'],
                ['Safe to run autonomously', 'Internal research, drafting, CRM hygiene, task planning, and low-risk workflow runs that stay inside the workspace. These actions are still logged in the activity feed.'],
                ['How to review well', 'Every request includes a plain-language summary, the concrete impact, and the reason it cannot wait or run without approval. Approve, reject, or ask for a revision with a note that the team can act on.'],
            ]],
            ['doc-6', 'n8n Workflow Naming & Error Handling', 'Conventions that keep automation readable: verb-first names, one job per workflow, explicit failure paths.', 'Technical', 'arka', 'Dec 22', 6, false, [
                ['Naming', 'Name workflows by the journey they complete: “Lead Intake → CRM Enrichment”, not “CRM Sync v3”. Each workflow should have one clear outcome and fewer than ten nodes where possible.'],
                ['Failure paths', 'Every external call needs a retry policy and a dead-letter path. If a workflow touches the CRM, publishing, or billing, the failure branch must notify the responsible AI Employee and create a task for follow-up.'],
                ['Observability', 'Log workflow ID, trigger source, duration, and outcome. A green dashboard is not proof; the last successful run and the error rate should always be visible next to the workflow.'],
            ]],
            ['doc-7', 'Yayasan Pelita Ilmu Onboarding Notes', 'Kickoff decisions, stakeholders, and open items for the first AI Workforce client.', 'Client', 'maya', 'Dec 18', 5, false, [
                ['Stakeholders', 'Ibu Sari is the executive sponsor; Pak Hendra leads IT and will own workspace access. Weekly check-ins happen every Tuesday at 10:00 WIB.'],
                ['First 30 days', 'Week 1: workspace setup and data hygiene. Week 2: lead intake workflow live. Week 3: content approval queue. Week 4: Founder review and expansion plan.'],
                ['Open items', 'Waiting on the final list of users, brand asset access, and confirmation of the data retention policy. Raka owns follow-up on all three.'],
            ]],
        ];

        foreach ($docs as [$id, $title, $excerpt, $category, $authorId, $updated, $readMinutes, $bookmarked, $sections]) {
            Document::updateOrCreate(['id' => $id], [
                'title' => $title,
                'excerpt' => $excerpt,
                'category' => $category,
                'author_agent_id' => $authorId,
                'updated_label' => $updated,
                'read_minutes' => $readMinutes,
            ]);

            DocumentSection::where('document_id', $id)->delete();
            foreach ($sections as $index => [$heading, $body]) {
                DocumentSection::create([
                    'document_id' => $id,
                    'heading' => $heading,
                    'body' => $body,
                    'sort_order' => $index,
                ]);
            }

            if ($bookmarked && $founderId) {
                DB::table('document_bookmarks')->updateOrInsert(
                    ['user_id' => $founderId, 'document_id' => $id],
                    ['created_at' => now(), 'updated_at' => now()],
                );
            }
        }
    }

    private function seedLeads(): void
    {
        $leads = [
            ['lead-1', 'Yayasan Cendekia Mandiri', 'Ibu Ratna Wulandari', 65, 'new', 'Website', 'raka', 'Book discovery call', 'Today'],
            ['lead-2', 'SMA Bina Dharma', 'Pak Yusuf Hidayat', 42, 'new', 'Referral', 'raka', 'Qualify budget owner', 'Yesterday'],
            ['lead-3', 'Edukasi Nusantara', 'Pak Andi Prasetyo', 85, 'qualified', 'LinkedIn', 'raka', 'Send proposal outline', 'Today'],
            ['lead-4', 'Prima EduTech', 'Ibu Larasati Putri', 54, 'qualified', 'Webinar', 'maya', 'Technical scoping call', 'Jan 3'],
            ['lead-5', 'Sekolah Cendekia Harapan', 'Ibu Maria Gunawan', 120, 'proposal', 'Referral', 'raka', 'Proposal review · Jan 8', 'Jan 4'],
            ['lead-6', 'Koperasi Guru Digital', 'Pak Dimas Anggara', 96, 'negotiation', 'Outbound', 'raka', 'Confirm contract terms', 'Yesterday'],
            ['lead-7', 'Yayasan Pelita Ilmu', 'Ibu Sari Kusuma', 145, 'won', 'Referral', 'raka', 'Kickoff · Jan 12', 'Dec 30'],
        ];

        foreach ($leads as [$id, $company, $contact, $value, $stage, $source, $ownerId, $nextStep, $updated]) {
            Lead::updateOrCreate(['id' => $id], [
                'company' => $company,
                'contact' => $contact,
                'value_idr' => $value * 1_000_000,
                'stage' => $stage,
                'source' => $source,
                'owner_agent_id' => $ownerId,
                'next_step' => $nextStep,
                'updated_label' => $updated,
            ]);
        }
    }

    private function seedContent(): void
    {
        $items = [
            ['cnt-1', 'Why AI Employees beat chatbots', 'LinkedIn', 5, 'published', 'maya', 'Founder post', 'AI Workforce Launch', 'A chatbot answers questions. An AI Employee owns an outcome. Here is how we structure roles, approvals, and accountability at IndoEZ.'],
            ['cnt-2', '5 tasks Dian can own this week', 'Instagram', 7, 'scheduled', 'maya', 'Carousel · 6 slides', 'AI Workforce Launch', 'A practical swipe-through for founders: weekly briefing, meeting synthesis, task routing, vendor research, and decision memos.'],
            ['cnt-3', 'The AI Operations Center', 'Email', 9, 'draft', 'maya', 'Newsletter', 'Founder Field Notes', 'Issue 01: what changes when five AI Employees report to one dashboard, and what the Founder still decides.'],
            ['cnt-4', 'Case study: Yayasan Pelita Ilmu', 'LinkedIn', 12, 'review', 'maya', 'Case study', 'Proof in Practice', 'How one school foundation cut lead response time from two days to 20 minutes with an AI intake workflow and a human approval step.'],
            ['cnt-5', 'A day with five AI Employees', 'Instagram', 14, 'draft', 'maya', 'Reel · 45 sec', 'AI Workforce Launch', 'Follow one Founder request from a single instruction to a merged feasibility report, approval, and delivered proposal.'],
            ['cnt-6', 'Webinar: AI for school leaders', 'Email', 19, 'scheduled', 'maya', 'Invitation', 'AI for School Leaders', 'Join our 45-minute session on practical, safe AI adoption for principals and foundation directors. Limited to 60 seats.'],
            ['cnt-7', 'Build vs buy an AI workforce', 'LinkedIn', 21, 'review', 'maya', 'Founder post', 'Founder Field Notes', 'The real cost of building an internal AI team is not the model bill. It is orchestration, approvals, and knowing what to measure.'],
            ['cnt-8', 'Before / after school admin workflow', 'Instagram', 26, 'draft', 'maya', 'Carousel · 5 slides', 'AI for School Leaders', 'A visual breakdown of a weekly reporting workflow before and after an AI Employee takes over the first draft.'],
            ['cnt-9', 'January field notes', 'Email', 28, 'draft', 'maya', 'Newsletter', 'Founder Field Notes', 'What we shipped, what we learned from the first pilot, and the one metric that mattered most this month.'],
        ];

        foreach ($items as [$id, $title, $channel, $day, $status, $ownerId, $format, $campaign, $excerpt]) {
            ContentItem::updateOrCreate(['id' => $id], [
                'title' => $title,
                'channel' => $channel,
                'day' => $day,
                'status' => $status,
                'owner_agent_id' => $ownerId,
                'format' => $format,
                'campaign' => $campaign,
                'excerpt' => $excerpt,
            ]);
        }
    }

    private function seedActivities(CarbonInterface $today): void
    {
        $activities = [
            ['act-1', 'Maya completed the launch narrative draft', 'Marketing', 'completed', '09:20'],
            ['act-2', 'Arka submitted the architecture estimate for review', 'Engineering', 'review', '09:05'],
            ['act-3', 'Nara updated research findings on school demand', 'Research', 'doc', '08:45'],
            ['act-4', 'Workflow “Lead Intake → CRM Enrichment” ran successfully', 'Automation', 'workflow', '08:30'],
            ['act-5', 'Raka advanced Edukasi Nusantara to Qualified', 'Business', 'crm', '08:12'],
        ];

        foreach ($activities as [$id, $text, $context, $kind, $time]) {
            Activity::updateOrCreate(['id' => $id], [
                'text' => $text,
                'context' => $context,
                'kind' => $kind,
                'occurred_at' => $today->copy()->setTimeFromTimeString($time),
            ]);
        }
    }
}

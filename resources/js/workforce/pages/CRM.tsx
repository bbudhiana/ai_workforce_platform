import { ArrowRight, CircleCheck, Plus, TrendingUp } from 'lucide-react';
import { cn } from '../cn';
import { LEAD_LABELS, LEAD_STAGES, formatRpJt, pipelineValue } from '../logic';
import { useWorkforce } from '../store';
import type { Lead, LeadStage } from '../types';
import { useUI } from '../ui-context';
import {
    AgentAvatar,
    PageHeader,
    Pill,
    ProgressBar,
    type Tone,
} from '../components/ui';

const stageMeta: Record<
    LeadStage,
    { tone: Tone; dot: string; probability: number }
> = {
    new: { tone: 'blue', dot: 'bg-electric-soft', probability: 15 },
    qualified: { tone: 'cyan', dot: 'bg-cyan', probability: 35 },
    proposal: { tone: 'violet', dot: 'bg-violet', probability: 60 },
    negotiation: { tone: 'amber', dot: 'bg-amber', probability: 80 },
    won: { tone: 'mint', dot: 'bg-mint', probability: 100 },
};

function LeadCard({ lead }: { lead: Lead }) {
    const { state, dispatch } = useWorkforce();
    const { toast, openAgent } = useUI();
    const owner = state.agents.find((agent) => agent.id === lead.ownerId);
    const meta = stageMeta[lead.stage];
    const stageIndex = LEAD_STAGES.indexOf(lead.stage);
    const nextStage =
        stageIndex < LEAD_STAGES.length - 1
            ? LEAD_STAGES[stageIndex + 1]
            : null;

    function advance() {
        if (!nextStage) return;
        dispatch({ type: 'ADVANCE_LEAD', id: lead.id });
        toast(
            nextStage === 'won'
                ? `Deal won: ${lead.company} · ${formatRpJt(lead.value)}. Onboarding workflow triggered.`
                : `${lead.company} moved to ${LEAD_LABELS[nextStage]}.`,
            nextStage === 'won' ? 'success' : 'info',
        );
    }

    return (
        <article className="panel-soft card-hover p-4">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <h3 className="font-display text-[15px] leading-snug font-semibold tracking-[-0.015em] text-white">
                        {lead.company}
                    </h3>
                    <p className="mt-1 text-[11.5px] text-mist">
                        {lead.contact}
                    </p>
                </div>
                {owner && (
                    <button
                        type="button"
                        onClick={() => openAgent(owner.id)}
                        aria-label={`Open ${owner.name}'s profile`}
                        className="shrink-0 rounded-full transition-transform hover:scale-110"
                    >
                        <AgentAvatar agent={owner} size="sm" showStatus />
                    </button>
                )}
            </div>

            <div className="mt-3.5 flex items-end justify-between gap-2">
                <div>
                    <div className="tabnum font-display text-[22px] leading-none font-semibold tracking-[-0.035em] text-white">
                        {formatRpJt(lead.value)}
                    </div>
                    <div className="mt-1.5 font-mono text-[9px] tracking-[0.1em] text-dim uppercase">
                        Deal value
                    </div>
                </div>
                <Pill tone={meta.tone}>{lead.source}</Pill>
            </div>

            <div className="mt-4 rounded-xl border border-white/[0.06] bg-[#051326]/70 px-3 py-2.5">
                <div className="font-mono text-[8.5px] tracking-[0.12em] text-dim uppercase">
                    Next step
                </div>
                <div className="mt-1 text-[11.5px] leading-snug font-medium text-[#dbe8fb]">
                    {lead.nextStep}
                </div>
            </div>

            <div className="mt-3.5">
                <div className="flex items-center justify-between font-mono text-[9px] tracking-[0.1em] text-dim uppercase">
                    <span>Close probability</span>
                    <span className="tabnum text-mist">
                        {meta.probability}%
                    </span>
                </div>
                <ProgressBar
                    value={meta.probability}
                    tone={meta.tone === 'slate' ? 'blue' : meta.tone}
                    className="mt-2"
                />
            </div>

            {nextStage ? (
                <button
                    type="button"
                    className="btn btn-ghost btn-sm mt-4 w-full"
                    onClick={advance}
                >
                    Advance to {LEAD_LABELS[nextStage]}
                    <ArrowRight size={13} />
                </button>
            ) : (
                <div className="mt-4 flex h-[34px] items-center justify-center gap-2 rounded-[10px] border border-mint/25 bg-mint/[0.07] font-mono text-[10px] font-medium tracking-[0.08em] text-mint uppercase">
                    <CircleCheck size={13} />
                    Closed won · {lead.updated}
                </div>
            )}
        </article>
    );
}

export function CRMPage() {
    const { state } = useWorkforce();
    const { openNewLead } = useUI();
    const openPipeline = pipelineValue(state.leads);
    const won = state.leads
        .filter((lead) => lead.stage === 'won')
        .reduce((sum, lead) => sum + lead.value, 0);
    const weighted = Math.round(
        state.leads.reduce((sum, lead) => {
            const probability =
                lead.stage === 'won' ? 100 : stageMeta[lead.stage].probability;
            return sum + (lead.value * probability) / 100;
        }, 0),
    );
    const activeLeads = state.leads.filter(
        (lead) => lead.stage !== 'won',
    ).length;

    const stats = [
        {
            label: 'Open pipeline',
            value: formatRpJt(openPipeline),
            hint: `${activeLeads} active opportunities`,
            icon: TrendingUp,
        },
        {
            label: 'Won this month',
            value: formatRpJt(won),
            hint: 'Closed-won value',
            icon: CircleCheck,
        },
        {
            label: 'Weighted forecast',
            value: formatRpJt(weighted),
            hint: 'Value × close probability',
            icon: TrendingUp,
        },
        {
            label: 'Average deal',
            value: formatRpJt(
                Math.round(openPipeline / Math.max(1, activeLeads)),
            ),
            hint: 'Across open pipeline',
            icon: TrendingUp,
        },
    ];

    return (
        <div className="mx-auto w-full max-w-[1480px] space-y-5 px-4 py-6 sm:px-6 sm:py-7 xl:px-8">
            <PageHeader
                eyebrow="Business & CRM"
                title="Business & CRM"
                description="Raka and Maya keep every conversation moving, while you see the full pipeline at a glance. Advance a lead as commitments become real."
            >
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={openNewLead}
                >
                    <Plus size={16} />
                    New lead
                </button>
            </PageHeader>

            <section
                aria-label="Pipeline summary"
                className="panel grid grid-cols-2 gap-px overflow-hidden p-0 xl:grid-cols-4"
            >
                {stats.map((stat) => (
                    <div
                        key={stat.label}
                        className="bg-[linear-gradient(180deg,rgba(11,29,57,0.94),rgba(6,19,40,0.96))] p-4 sm:p-5"
                    >
                        <div className="font-mono text-[9.5px] font-medium tracking-[0.14em] text-dim uppercase">
                            {stat.label}
                        </div>
                        <div className="metric-num mt-3 text-[30px] text-white">
                            {stat.value}
                        </div>
                        <div className="mt-2 text-[11px] text-dim">
                            {stat.hint}
                        </div>
                    </div>
                ))}
            </section>

            <section aria-label="Sales pipeline">
                <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                    <div>
                        <h2 className="font-display text-xl font-semibold tracking-[-0.03em] text-white">
                            Pipeline
                        </h2>
                        <p className="mt-1 text-[12.5px] text-dim">
                            Use “Advance” on a lead to move it to the next stage
                            and notify the team. Scroll sideways to see every
                            stage.
                        </p>
                    </div>
                    <Pill tone="slate">{state.clock.monthLabel}</Pill>
                </div>

                <div className="flex gap-3.5 overflow-x-auto pb-3">
                    {LEAD_STAGES.map((stage) => {
                        const leads = state.leads.filter(
                            (lead) => lead.stage === stage,
                        );
                        const total = leads.reduce(
                            (sum, lead) => sum + lead.value,
                            0,
                        );
                        const meta = stageMeta[stage];
                        return (
                            <div
                                key={stage}
                                className="flex w-[254px] shrink-0 flex-col gap-3"
                            >
                                <div className="panel-soft px-4 py-3">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-white uppercase">
                                            <span
                                                className={cn(
                                                    'h-2 w-2 rounded-full',
                                                    meta.dot,
                                                )}
                                            />
                                            {LEAD_LABELS[stage]}
                                        </span>
                                        <span className="tabnum flex h-5 min-w-5 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] px-1.5 font-mono text-[9.5px] text-mist">
                                            {leads.length}
                                        </span>
                                    </div>
                                    <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-dim">
                                        <span className="tabnum">
                                            {formatRpJt(total)}
                                        </span>
                                        <span>
                                            {Math.round(
                                                (total /
                                                    Math.max(
                                                        1,
                                                        state.leads.reduce(
                                                            (sum, lead) =>
                                                                sum +
                                                                lead.value,
                                                            0,
                                                        ),
                                                    )) *
                                                    100,
                                            )}
                                            % of book
                                        </span>
                                    </div>
                                </div>

                                {leads.length === 0 ? (
                                    <div className="flex min-h-[126px] items-center justify-center rounded-2xl border border-dashed border-white/[0.09] px-4 text-center text-[11.5px] leading-relaxed text-dim">
                                        No leads at this stage yet.
                                    </div>
                                ) : (
                                    leads.map((lead) => (
                                        <LeadCard key={lead.id} lead={lead} />
                                    ))
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}

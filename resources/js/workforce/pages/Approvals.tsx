import { useEffect, useState } from 'react';
import {
    Check,
    CircleCheck,
    CircleX,
    Clock,
    FileText,
    Megaphone,
    Send,
    ShieldCheck,
    Workflow,
    X,
} from 'lucide-react';
import { cn } from '../cn';
import { useWorkforce } from '../store';
import type { Approval, RiskLevel } from '../types';
import { useUI } from '../ui-context';
import {
    AgentAvatar,
    EmptyState,
    PageHeader,
    Pill,
    type Tone,
} from '../components/ui';

const riskTone: Record<RiskLevel, Tone> = {
    low: 'mint',
    medium: 'amber',
    high: 'rose',
};

const categoryIcon: Record<string, typeof FileText> = {
    Deliverable: FileText,
    Outbound: Send,
    Campaign: Megaphone,
    Engineering: Workflow,
    Brand: Megaphone,
};

function ApprovalListItem({
    approval,
    active,
    onSelect,
}: {
    approval: Approval;
    active: boolean;
    onSelect: () => void;
}) {
    const { state } = useWorkforce();
    const agent = state.agents.find((item) => item.id === approval.requestedBy);
    const Icon = categoryIcon[approval.category] ?? ShieldCheck;
    const pending = approval.status === 'pending';

    return (
        <button
            type="button"
            onClick={onSelect}
            aria-current={active ? 'true' : undefined}
            className={cn(
                'relative w-full border-b border-white/[0.055] px-4 py-4 text-left transition-colors last:border-b-0 sm:px-5',
                active
                    ? 'bg-[linear-gradient(90deg,rgba(47,107,255,0.19),rgba(47,107,255,0.035))]'
                    : 'hover:bg-white/[0.028]',
            )}
        >
            {active && (
                <span className="absolute top-1/2 left-0 h-9 w-[3px] -translate-y-1/2 rounded-r-full bg-cyan shadow-[0_0_12px_rgba(34,211,238,0.85)]" />
            )}
            <div className="flex items-start gap-3">
                <span
                    className={cn(
                        'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
                        active
                            ? 'border-electric/40 bg-electric/15 text-electric-soft'
                            : 'border-white/10 bg-white/[0.035] text-mist',
                    )}
                >
                    <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                        <h3 className="text-[13px] leading-snug font-semibold text-[#e8f1ff]">
                            {approval.title}
                        </h3>
                        {pending ? (
                            <Pill tone={riskTone[approval.risk]}>
                                {approval.risk}
                            </Pill>
                        ) : (
                            <Pill
                                tone={
                                    approval.status === 'approved'
                                        ? 'mint'
                                        : 'rose'
                                }
                                dot
                            >
                                {approval.status}
                            </Pill>
                        )}
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[10.5px] text-dim">
                        {agent && <AgentAvatar agent={agent} size="xs" />}
                        <span className="font-medium text-mist">
                            {agent?.name}
                        </span>
                        <span className="text-dim/40">·</span>
                        <span className="font-mono tracking-[0.08em] uppercase">
                            {approval.category}
                        </span>
                        <span className="text-dim/40">·</span>
                        <span className="inline-flex items-center gap-1 font-mono">
                            <Clock size={11} />
                            {pending ? approval.due : approval.decidedAt}
                        </span>
                    </div>
                </div>
            </div>
        </button>
    );
}

export function ApprovalsPage() {
    const { state, dispatch } = useWorkforce();
    const { toast } = useUI();
    const [tab, setTab] = useState<'pending' | 'history'>('pending');
    const [selectedId, setSelectedId] = useState<string | null>(
        state.approvals.find((approval) => approval.status === 'pending')?.id ??
            null,
    );
    const [note, setNote] = useState('');

    const pending = state.approvals.filter(
        (approval) => approval.status === 'pending',
    );
    const history = state.approvals.filter(
        (approval) => approval.status !== 'pending',
    );
    const list = tab === 'pending' ? pending : history;
    const selected =
        list.find((approval) => approval.id === selectedId) ?? list[0] ?? null;
    const selectedAgent = selected
        ? state.agents.find((agent) => agent.id === selected.requestedBy)
        : undefined;

    useEffect(() => {
        setNote('');
    }, [selected?.id, tab]);

    function changeTab(next: 'pending' | 'history') {
        setTab(next);
        const nextList = next === 'pending' ? pending : history;
        setSelectedId(nextList[0]?.id ?? null);
    }

    function decide(decision: 'approved' | 'rejected') {
        if (!selected) return;
        const current = selected;
        const remaining = pending.filter(
            (approval) => approval.id !== current.id,
        );
        dispatch({ type: 'DECIDE_APPROVAL', id: current.id, decision, note });
        setNote('');

        if (remaining.length > 0) {
            setSelectedId(remaining[0].id);
        } else {
            setSelectedId(null);
        }

        const agentName = selectedAgent?.name ?? 'The team';
        toast(
            decision === 'approved'
                ? `Approved. ${agentName} can proceed and will log the outcome.`
                : `Rejected. ${agentName} has been notified with your note.`,
            decision === 'approved' ? 'success' : 'warning',
        );
    }

    return (
        <div className="mx-auto w-full max-w-[1480px] space-y-5 px-4 py-6 sm:px-6 sm:py-7 xl:px-8">
            <PageHeader
                eyebrow="Approval Center"
                title="Decisions stay with the Founder."
                description="Agents can research, draft, and prepare work on their own. Anything that spends money, contacts a client, or goes public waits for your sign-off here."
            >
                <div className="flex items-center gap-2.5">
                    <Pill tone="amber" dot>
                        {pending.length} awaiting review
                    </Pill>
                    <Pill tone="slate">{history.length} in history</Pill>
                </div>
            </PageHeader>

            <div className="grid items-start gap-5 lg:grid-cols-12">
                <section
                    aria-label="Approval queue"
                    className="panel overflow-hidden p-0 lg:col-span-5 xl:col-span-4"
                >
                    <div className="flex border-b border-white/[0.07]">
                        {(['pending', 'history'] as const).map((value) => {
                            const active = tab === value;
                            const label =
                                value === 'pending' ? 'Pending' : 'History';
                            const count =
                                value === 'pending'
                                    ? pending.length
                                    : history.length;
                            return (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => changeTab(value)}
                                    aria-pressed={active}
                                    className={cn(
                                        'relative flex flex-1 items-center justify-center gap-2 px-4 py-3.5 text-[12.5px] font-semibold transition-colors',
                                        active
                                            ? 'text-white'
                                            : 'text-dim hover:text-mist',
                                    )}
                                >
                                    {label}
                                    <span
                                        className={cn(
                                            'tabnum rounded-full px-1.5 py-0.5 font-mono text-[9.5px] leading-none',
                                            active
                                                ? 'bg-electric/25 text-electric-soft'
                                                : 'bg-white/[0.05] text-dim',
                                        )}
                                    >
                                        {count}
                                    </span>
                                    {active && (
                                        <span className="absolute inset-x-5 bottom-0 h-0.5 rounded-full bg-cyan" />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {list.length === 0 ? (
                        <div className="px-5 py-10 text-center">
                            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-mint/25 bg-mint/10 text-mint">
                                {tab === 'pending' ? (
                                    <CircleCheck size={18} />
                                ) : (
                                    <ShieldCheck size={18} />
                                )}
                            </div>
                            <p className="mt-3 font-display text-[15px] font-semibold text-white">
                                {tab === 'pending'
                                    ? 'Queue is clear'
                                    : 'No decisions yet'}
                            </p>
                            <p className="mt-1 text-[12px] leading-relaxed text-dim">
                                {tab === 'pending'
                                    ? 'New requests will appear here as soon as an agent needs your sign-off.'
                                    : 'Approved and rejected requests will be kept here as your decision log.'}
                            </p>
                        </div>
                    ) : (
                        <div className="max-h-[620px] overflow-y-auto">
                            {list.map((approval) => (
                                <ApprovalListItem
                                    key={approval.id}
                                    approval={approval}
                                    active={selected?.id === approval.id}
                                    onSelect={() => setSelectedId(approval.id)}
                                />
                            ))}
                        </div>
                    )}
                </section>

                <section
                    aria-label="Approval detail"
                    className="panel overflow-hidden p-0 lg:col-span-7 xl:col-span-8"
                >
                    {!selected ? (
                        <EmptyState
                            icon={<ShieldCheck size={21} />}
                            title={
                                tab === 'pending'
                                    ? 'You are all caught up.'
                                    : 'No decision history yet.'
                            }
                            body={
                                tab === 'pending'
                                    ? 'Nothing needs your approval right now. The team will keep working inside its guardrails and escalate the next important decision here.'
                                    : 'Once you approve or reject a request, the decision and your note will be recorded here.'
                            }
                            action={
                                tab === 'pending' && history.length > 0 ? (
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-sm"
                                        onClick={() => changeTab('history')}
                                    >
                                        View decision history
                                    </button>
                                ) : (
                                    <span className="chip">
                                        Pending queue is empty
                                    </span>
                                )
                            }
                        />
                    ) : (
                        <>
                            <div className="border-b border-white/[0.07] p-5 sm:p-6">
                                <div className="flex flex-wrap items-center gap-2">
                                    <Pill tone="blue">{selected.category}</Pill>
                                    <Pill tone={riskTone[selected.risk]} dot>
                                        {selected.risk} risk
                                    </Pill>
                                    {selected.status !== 'pending' && (
                                        <Pill
                                            tone={
                                                selected.status === 'approved'
                                                    ? 'mint'
                                                    : 'rose'
                                            }
                                            dot
                                        >
                                            {selected.status}
                                        </Pill>
                                    )}
                                    <span className="ml-auto hidden font-mono text-[9.5px] tracking-[0.12em] text-dim uppercase sm:inline">
                                        Request {selected.id.replace('a-', '')}
                                    </span>
                                </div>
                                <h2 className="mt-4 max-w-2xl font-display text-[clamp(1.35rem,2.3vw,1.8rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-white">
                                    {selected.title}
                                </h2>
                                <p className="mt-3 max-w-3xl text-[13.5px] leading-relaxed text-mist">
                                    {selected.summary}
                                </p>
                            </div>

                            <div className="p-5 sm:p-6">
                                <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                    <div className="panel-soft px-3.5 py-3">
                                        <dt className="font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                                            Requested by
                                        </dt>
                                        <dd className="mt-2 flex items-center gap-2">
                                            {selectedAgent && (
                                                <AgentAvatar
                                                    agent={selectedAgent}
                                                    size="sm"
                                                    showStatus
                                                />
                                            )}
                                            <span>
                                                <span className="block text-[12.5px] font-semibold text-white">
                                                    {selectedAgent?.name}
                                                </span>
                                                <span className="block text-[10.5px] text-dim">
                                                    {selectedAgent?.role}
                                                </span>
                                            </span>
                                        </dd>
                                    </div>
                                    <div className="panel-soft px-3.5 py-3">
                                        <dt className="font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                                            Scope / value
                                        </dt>
                                        <dd className="mt-2 text-[12.5px] leading-snug font-semibold text-white">
                                            {selected.value ?? '—'}
                                        </dd>
                                    </div>
                                    <div className="panel-soft px-3.5 py-3">
                                        <dt className="font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                                            {selected.status === 'pending'
                                                ? 'Decision needed by'
                                                : 'Decided at'}
                                        </dt>
                                        <dd className="mt-2 text-[12.5px] font-semibold text-white">
                                            {selected.status === 'pending'
                                                ? selected.due
                                                : selected.decidedAt}
                                        </dd>
                                    </div>
                                    <div className="panel-soft px-3.5 py-3">
                                        <dt className="font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                                            Submitted
                                        </dt>
                                        <dd className="mt-2 text-[12.5px] font-semibold text-white">
                                            {selected.createdAt}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.022] p-4 sm:p-5">
                                    <h3 className="font-mono text-[9.5px] font-medium tracking-[0.15em] text-dim uppercase">
                                        Why this needs your review
                                    </h3>
                                    <ul className="mt-3 space-y-2.5">
                                        {selected.details.map((detail) => (
                                            <li
                                                key={detail}
                                                className="flex gap-2.5 text-[12.5px] leading-relaxed text-[#cfdef5]"
                                            >
                                                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-cyan/80" />
                                                {detail}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {selected.status === 'pending' ? (
                                    <>
                                        <div className="mt-5">
                                            <label
                                                htmlFor="decision-note"
                                                className="field-label"
                                            >
                                                Decision note{' '}
                                                <span className="tracking-normal text-dim/70 normal-case">
                                                    (optional)
                                                </span>
                                            </label>
                                            <textarea
                                                id="decision-note"
                                                rows={2}
                                                value={note}
                                                onChange={(event) =>
                                                    setNote(event.target.value)
                                                }
                                                placeholder="Add context or a condition the team should follow…"
                                                className="input resize-none"
                                            />
                                        </div>
                                        <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-white/[0.07] pt-5 sm:flex-row sm:justify-end">
                                            <button
                                                type="button"
                                                className="btn btn-danger"
                                                onClick={() =>
                                                    decide('rejected')
                                                }
                                            >
                                                <X size={15} />
                                                Reject request
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-primary"
                                                onClick={() =>
                                                    decide('approved')
                                                }
                                            >
                                                <Check size={16} />
                                                Approve &amp; proceed
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <div
                                        className={cn(
                                            'mt-5 rounded-2xl border p-4 sm:p-5',
                                            selected.status === 'approved'
                                                ? 'border-mint/25 bg-mint/[0.055]'
                                                : 'border-rose/25 bg-rose/[0.055]',
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                'flex items-center gap-2 text-[12px] font-semibold',
                                                selected.status === 'approved'
                                                    ? 'text-mint'
                                                    : 'text-rose',
                                            )}
                                        >
                                            {selected.status === 'approved' ? (
                                                <CircleCheck size={16} />
                                            ) : (
                                                <CircleX size={16} />
                                            )}
                                            {selected.status === 'approved'
                                                ? 'Approved by Founder'
                                                : 'Rejected by Founder'}
                                            <span className="ml-auto font-mono text-[10px] font-normal text-dim">
                                                {selected.decidedAt}
                                            </span>
                                        </div>
                                        <p className="mt-2.5 text-[13px] leading-relaxed text-[#d5e3f8]">
                                            {selected.decisionNote ??
                                                'No note was added to this decision.'}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </section>
            </div>
        </div>
    );
}

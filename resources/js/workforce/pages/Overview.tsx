import {
    useState,
    type FormEvent,
    type KeyboardEvent,
    type ReactNode,
} from 'react';
import {
    Activity,
    ArrowRight,
    ArrowUpRight,
    Bot,
    BookOpen,
    CircleCheck,
    Eye,
    Handshake,
    ListChecks,
    Megaphone,
    Send,
    Settings,
    ShieldCheck,
    ShieldX,
    Sparkles,
    Workflow,
} from 'lucide-react';
import { cn } from '../cn';
import { shortText } from '../logic';
import { useWorkforce } from '../store';
import type { ActivityKind, Agent, PageId } from '../types';
import { useUI } from '../ui-context';
import { AgentAvatar, Pill, ProgressBar } from '../components/ui';

type ProgressTone = 'blue' | 'cyan' | 'violet' | 'amber' | 'rose';

const activityStyle: Record<
    ActivityKind,
    { icon: typeof Activity; tone: string }
> = {
    completed: {
        icon: CircleCheck,
        tone: 'text-mint bg-mint/10 border-mint/20',
    },
    review: {
        icon: Eye,
        tone: 'text-electric-soft bg-electric/12 border-electric/25',
    },
    approved: {
        icon: ShieldCheck,
        tone: 'text-mint bg-mint/10 border-mint/20',
    },
    rejected: { icon: ShieldX, tone: 'text-rose bg-rose/10 border-rose/20' },
    task: {
        icon: ListChecks,
        tone: 'text-electric-soft bg-electric/12 border-electric/25',
    },
    agent: { icon: Bot, tone: 'text-cyan bg-cyan/10 border-cyan/20' },
    workflow: {
        icon: Workflow,
        tone: 'text-violet bg-violet/10 border-violet/20',
    },
    crm: { icon: Handshake, tone: 'text-amber bg-amber/10 border-amber/20' },
    marketing: { icon: Megaphone, tone: 'text-rose bg-rose/10 border-rose/20' },
    doc: { icon: BookOpen, tone: 'text-cyan bg-cyan/10 border-cyan/20' },
    system: {
        icon: Settings,
        tone: 'text-mist bg-white/[0.05] border-white/10',
    },
};

function teamTone(index: number): ProgressTone {
    return (['blue', 'cyan', 'violet', 'amber', 'rose'] as ProgressTone[])[
        index % 5
    ];
}

function Orbit({ agents, score }: { agents: Agent[]; score: number }) {
    const { openAgent } = useUI();
    const angles = [-118, -25, 200, 135, 40];
    const radius = 38;
    const points = agents.map((agent, index) => {
        const angle = (angles[index % angles.length] * Math.PI) / 180;
        return {
            agent,
            x: 50 + radius * Math.cos(angle),
            y: 50 + radius * Math.sin(angle),
        };
    });

    return (
        <div
            className="relative mx-auto aspect-square w-full max-w-[370px] select-none"
            role="group"
            aria-label="Workforce orbit: click an agent to open their profile"
        >
            <div className="bg-glow-blue absolute inset-[6%] rounded-full" />
            <div className="absolute inset-[9%] rounded-full border border-white/[0.055]" />
            <div className="absolute inset-[24%] rounded-full border border-dashed border-white/[0.075]" />
            <div className="absolute inset-[40%] rounded-full border border-white/[0.05]" />

            <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 h-full w-full"
                aria-hidden="true"
            >
                {points.map(({ agent, x, y }) => (
                    <g key={agent.id}>
                        <line
                            x1="50"
                            y1="50"
                            x2={x}
                            y2={y}
                            stroke="rgba(111,157,255,0.28)"
                            strokeWidth="0.32"
                        />
                        <line
                            x1="50"
                            y1="50"
                            x2={x}
                            y2={y}
                            stroke={agent.accent}
                            strokeWidth="0.42"
                            strokeLinecap="round"
                            className="orbit-line"
                            opacity={agent.status === 'active' ? 0.85 : 0.2}
                        />
                    </g>
                ))}
            </svg>

            <div className="absolute top-1/2 left-1/2 flex h-[34%] min-h-[112px] w-[34%] min-w-[112px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-electric/45 bg-[radial-gradient(circle_at_35%_25%,rgba(64,126,255,0.5),rgba(5,17,36,0.97)_68%)] text-center shadow-[0_0_50px_-8px_rgba(47,107,255,0.7),inset_0_1px_0_rgba(255,255,255,0.18)]">
                <span className="font-mono text-[8px] font-medium tracking-[0.17em] text-cyan uppercase sm:text-[8.5px]">
                    Workforce score
                </span>
                <span className="mt-1 font-display text-[32px] leading-none font-semibold tracking-[-0.055em] text-white sm:text-[38px]">
                    {score.toFixed(0)}
                    <span className="text-base text-electric-soft sm:text-lg">
                        %
                    </span>
                </span>
                <span className="mt-1.5 font-mono text-[8px] tracking-[0.14em] text-dim uppercase">
                    Target 90%
                </span>
            </div>

            {points.map(({ agent, x, y }) => (
                <button
                    key={agent.id}
                    type="button"
                    onClick={() => openAgent(agent.id)}
                    aria-label={`Open ${agent.name}, ${agent.role}, ${agent.status}`}
                    className="group absolute z-10 h-0 w-0"
                    style={{ left: `${x}%`, top: `${y}%` }}
                >
                    <span className="absolute top-0 left-0 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5">
                        <span
                            className="flex h-11 w-11 items-center justify-center rounded-full border font-display text-[13px] font-semibold transition-transform duration-200 group-hover:scale-110 sm:h-[46px] sm:w-[46px]"
                            style={{
                                color: agent.accent,
                                borderColor: `${agent.accent}99`,
                                background: `radial-gradient(circle at 30% 25%, ${agent.accent}44, rgba(6,20,41,0.96) 72%)`,
                                boxShadow: `0 0 26px -6px ${agent.accent}aa, inset 0 1px 0 rgba(255,255,255,0.14)`,
                                opacity: agent.status === 'paused' ? 0.55 : 1,
                            }}
                        >
                            {agent.initials}
                        </span>
                        <span className="rounded-md bg-[#061326]/85 px-1.5 py-0.5 font-mono text-[9px] font-medium tracking-[0.08em] text-mist uppercase backdrop-blur-sm transition-colors group-hover:text-white">
                            {agent.name}
                        </span>
                    </span>
                </button>
            ))}
        </div>
    );
}

function MetricCell({
    label,
    value,
    hint,
    icon: Icon,
    tone,
    onClick,
    visual,
}: {
    label: string;
    value: number;
    hint: string;
    icon: typeof Bot;
    tone: 'blue' | 'cyan' | 'mint' | 'amber';
    onClick: () => void;
    visual?: ReactNode;
}) {
    const iconTones: Record<string, string> = {
        blue: 'border-electric/25 bg-electric/12 text-electric-soft',
        cyan: 'border-cyan/25 bg-cyan/10 text-cyan',
        mint: 'border-mint/25 bg-mint/10 text-mint',
        amber: 'border-amber/25 bg-amber/10 text-amber',
    };
    return (
        <button
            type="button"
            onClick={onClick}
            className="group relative bg-[linear-gradient(180deg,rgba(11,29,57,0.94),rgba(6,19,40,0.96))] p-4 text-left transition-colors duration-200 hover:bg-[linear-gradient(180deg,rgba(15,38,74,0.96),rgba(8,24,50,0.98))] sm:p-5"
        >
            <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[10px] font-medium tracking-[0.14em] text-mist uppercase">
                    {label}
                </span>
                <span
                    className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-[10px] border',
                        iconTones[tone],
                    )}
                >
                    <Icon size={15} />
                </span>
            </div>
            <div className="mt-4 flex items-end justify-between gap-3">
                <div>
                    <div className="metric-num text-[42px] text-white sm:text-[46px]">
                        {value}
                    </div>
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-dim">
                        {tone === 'amber' && value > 0 && (
                            <span className="h-1.5 w-1.5 rounded-full bg-amber shadow-[0_0_9px_rgba(246,184,85,0.9)]" />
                        )}
                        {hint}
                    </div>
                </div>
                {visual}
            </div>
        </button>
    );
}

export function OverviewPage() {
    const { state, dispatch } = useWorkforce();
    const { navigate, openAgent, openNewTask, toast } = useUI();
    const [instruction, setInstruction] = useState('');

    const tasksInProgress = state.tasks.filter(
        (task) => task.status === 'in_progress',
    ).length;
    const tasksCompleted = state.tasks.filter(
        (task) => task.status === 'completed',
    ).length;
    const pendingApprovals = state.approvals.filter(
        (approval) => approval.status === 'pending',
    ).length;
    const activeAgents = state.agents.filter(
        (agent) => agent.status === 'active',
    ).length;
    const delivered = state.agents.reduce(
        (sum, agent) => sum + agent.monthlyDone,
        0,
    );
    const avgSuccess =
        state.agents.reduce((sum, agent) => sum + agent.successRate, 0) /
        Math.max(1, state.agents.length);
    const avgCapacity =
        state.agents.reduce(
            (sum, agent) =>
                sum + agent.monthlyDone / Math.max(1, agent.monthlyTarget),
            0,
        ) / Math.max(1, state.agents.length);
    const score =
        Math.round((avgSuccess * 0.7 + avgCapacity * 100 * 0.3) * 10) / 10;
    const scoreDelta = state.analytics
        ? state.analytics.current.onTime - state.analytics.previous.onTime
        : null;
    const dian = state.agents.find((agent) => agent.id === 'dian');
    const nextGate = state.approvals.find(
        (approval) => approval.status === 'pending',
    );

    function delegate(event?: FormEvent) {
        event?.preventDefault();
        const message = instruction.trim();
        if (!message) return;
        if (dian?.status !== 'active') {
            toast(
                'Dian is paused. Activate Dian before delegating new work.',
                'warning',
            );
            return;
        }
        dispatch({
            type: 'ASSIGN_TASK',
            input: {
                title: shortText(message, 88),
                description: `Founder request: ${message}`,
                agentId: 'dian',
                project: 'Founder Requests',
                priority: 'high',
                due: 'Next week',
                status: 'backlog',
                source: 'founder',
            },
        });
        setInstruction('');
        toast(
            'Work assigned to Dian. The team will plan and route it.',
            'success',
        );
    }

    function onInstructionKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
            event.preventDefault();
            delegate();
        }
    }

    function go(page: PageId) {
        navigate(page);
    }

    return (
        <div className="mx-auto w-full max-w-[1480px] space-y-5 px-4 py-6 sm:px-6 sm:py-7 xl:px-8">
            <header className="animate-rise flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                    <p className="eyebrow flex items-center gap-2">
                        <span className="h-px w-6 bg-cyan/70" />
                        Executive Overview
                    </p>
                    <h1 className="mt-3 font-display text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-white">
                        Good morning, Founder.
                    </h1>
                    <p className="mt-2.5 text-sm text-mist">
                        Your AI workforce is ready to work.{' '}
                        <span className="text-dim">
                            {activeAgents} of {state.agents.length} agents
                            active
                            {pendingApprovals > 0
                                ? ` · ${pendingApprovals} decisions waiting for you`
                                : ' · no decisions waiting'}
                            .
                        </span>
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => go('tasks')}
                    >
                        View tasks
                        <ArrowRight size={15} />
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => openNewTask()}
                    >
                        <Sparkles size={15} />
                        Assign work
                    </button>
                </div>
            </header>

            <section
                aria-label="Workforce metrics"
                className="panel animate-rise grid grid-cols-2 gap-px overflow-hidden !rounded-[20px] p-0 [animation-delay:60ms] xl:grid-cols-4"
            >
                <MetricCell
                    label="AI Employees"
                    value={state.agents.length}
                    hint={`${activeAgents} of ${state.agents.length} active`}
                    icon={Bot}
                    tone="cyan"
                    onClick={() => go('employees')}
                    visual={
                        <div className="mb-1 hidden -space-x-2 sm:flex">
                            {state.agents.map((agent) => (
                                <AgentAvatar
                                    key={agent.id}
                                    agent={agent}
                                    size="xs"
                                    className="rounded-full ring-2 ring-[#081830]"
                                />
                            ))}
                        </div>
                    }
                />
                <MetricCell
                    label="Active Tasks"
                    value={tasksInProgress}
                    hint="Currently executing"
                    icon={Activity}
                    tone="blue"
                    onClick={() => go('tasks')}
                    visual={
                        <div
                            className="mb-2 hidden items-end gap-1 sm:flex"
                            aria-hidden="true"
                        >
                            {[9, 14, 8, 18, 11, 22, 16].map((height, index) => (
                                <span
                                    key={index}
                                    className="w-1 rounded-full bg-[linear-gradient(180deg,#77a2ff,#2f6bff)]"
                                    style={{
                                        height,
                                        opacity: 0.45 + index * 0.08,
                                    }}
                                />
                            ))}
                        </div>
                    }
                />
                <MetricCell
                    label="Completed Tasks"
                    value={tasksCompleted}
                    hint="Recorded deliverables"
                    icon={CircleCheck}
                    tone="mint"
                    onClick={() => go('tasks')}
                    visual={
                        <div
                            className="mb-1 hidden items-center gap-1.5 sm:flex"
                            aria-hidden="true"
                        >
                            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-mint/25 bg-mint/10 text-mint">
                                <CircleCheck size={15} />
                            </span>
                        </div>
                    }
                />
                <MetricCell
                    label="Pending Approval"
                    value={pendingApprovals}
                    hint={
                        pendingApprovals > 0
                            ? 'Require Founder review'
                            : 'You are all caught up'
                    }
                    icon={ShieldCheck}
                    tone="amber"
                    onClick={() => go('approvals')}
                    visual={
                        pendingApprovals > 0 ? (
                            <span className="mb-1.5 hidden h-9 w-9 items-center justify-center rounded-full border border-amber/25 bg-amber/10 text-amber transition group-hover:bg-amber/20 sm:flex">
                                <ArrowRight size={15} />
                            </span>
                        ) : undefined
                    }
                />
            </section>

            <div className="grid items-stretch gap-5 xl:grid-cols-12">
                <section
                    aria-labelledby="performance-title"
                    className="panel animate-rise flex flex-col overflow-hidden p-5 [animation-delay:120ms] sm:p-6 xl:col-span-8"
                >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <h2
                                id="performance-title"
                                className="font-display text-xl font-semibold tracking-[-0.03em] text-white"
                            >
                                AI Workforce Performance
                            </h2>
                            <p className="mt-1 text-[12.5px] text-dim">
                                Live operating picture across five agents.
                                Illustrative demo data.
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Pill tone="blue">This month</Pill>
                        </div>
                    </div>

                    <div className="mt-5 grid flex-1 items-center gap-6 lg:grid-cols-[minmax(0,236px)_minmax(0,1fr)]">
                        <div>
                            <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
                                <span className="metric-num text-[62px] text-white">
                                    {score.toFixed(1).replace(/\.0$/, '')}
                                    <span className="text-2xl text-electric-soft">
                                        %
                                    </span>
                                </span>
                                <span className="mb-2 inline-flex items-center gap-1 rounded-full border border-mint/25 bg-mint/10 px-2 py-0.5 font-mono text-[10px] font-medium text-mint">
                                    <ArrowUpRight size={11} />
                                    {scoreDelta === null
                                        ? 'No baseline'
                                        : `${scoreDelta > 0 ? '+' : ''}${scoreDelta} pts vs prior 30d`}
                                </span>
                            </div>
                            <p className="mt-1.5 text-[12.5px] text-mist">
                                Workforce score ·{' '}
                                <span className="text-dim">Target 90%</span>
                            </p>
                            <ProgressBar
                                value={score}
                                tone="blue"
                                className="mt-3 h-2"
                            />

                            <div className="mt-5 grid grid-cols-2 gap-2.5">
                                <div className="panel-soft px-3 py-2.5">
                                    <div className="font-mono text-[9px] tracking-[0.13em] text-dim uppercase">
                                        Quality
                                    </div>
                                    <div className="tabnum mt-1 font-display text-lg font-semibold text-white">
                                        {avgSuccess.toFixed(0)}%
                                    </div>
                                </div>
                                <div className="panel-soft px-3 py-2.5">
                                    <div className="font-mono text-[9px] tracking-[0.13em] text-dim uppercase">
                                        Capacity
                                    </div>
                                    <div className="tabnum mt-1 font-display text-lg font-semibold text-white">
                                        {Math.round(avgCapacity * 100)}%
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono text-[9.5px] tracking-[0.14em] text-dim uppercase">
                                        Team velocity
                                    </span>
                                    <span className="tabnum font-mono text-[9.5px] text-dim">
                                        {delivered} delivered
                                    </span>
                                </div>
                                {state.agents.map((agent, index) => (
                                    <button
                                        key={agent.id}
                                        type="button"
                                        onClick={() => openAgent(agent.id)}
                                        className="group flex w-full items-center gap-2.5 text-left"
                                    >
                                        <AgentAvatar agent={agent} size="xs" />
                                        <span className="w-10 shrink-0 text-[12px] font-medium text-mist transition-colors group-hover:text-white">
                                            {agent.name}
                                        </span>
                                        <ProgressBar
                                            value={
                                                (agent.monthlyDone /
                                                    Math.max(
                                                        1,
                                                        agent.monthlyTarget,
                                                    )) *
                                                100
                                            }
                                            tone={teamTone(index)}
                                            className="flex-1"
                                        />
                                        <span className="tabnum w-10 shrink-0 text-right font-mono text-[10px] text-dim">
                                            {agent.monthlyDone}/
                                            {agent.monthlyTarget}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <Orbit agents={state.agents} score={score} />
                    </div>

                    <div className="mt-6 flex flex-col gap-3 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-electric/25 bg-electric/12 text-electric-soft">
                                <Sparkles size={15} />
                            </span>
                            <div>
                                <div className="font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                                    Next Founder gate
                                </div>
                                <div className="mt-0.5 text-[12.5px] font-semibold text-[#dbe8fb]">
                                    {nextGate
                                        ? `${nextGate.title} · ${nextGate.due}`
                                        : 'No pending decisions in the queue'}
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            className="btn btn-ghost btn-sm self-start sm:self-auto"
                            onClick={() => navigate('approvals')}
                        >
                            Open approval queue
                            <ArrowRight size={14} />
                        </button>
                    </div>
                </section>

                <div className="flex flex-col gap-5 xl:col-span-4">
                    <section
                        aria-labelledby="delegate-title"
                        className="panel animate-rise overflow-hidden p-5 [animation-delay:160ms]"
                    >
                        <div className="pointer-events-none absolute -top-16 -right-12 h-44 w-44 rounded-full bg-electric/20 blur-3xl" />
                        <div className="relative">
                            <div className="flex items-center justify-between">
                                <h2
                                    id="delegate-title"
                                    className="font-display text-lg font-semibold tracking-[-0.025em] text-white"
                                >
                                    Delegate work
                                </h2>
                                <span className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.14em] text-cyan uppercase">
                                    <Sparkles size={12} />
                                    Founder → Dian
                                </span>
                            </div>
                            <form onSubmit={delegate} className="mt-3.5">
                                <label
                                    htmlFor="delegate-instruction"
                                    className="sr-only"
                                >
                                    Describe the outcome you need
                                </label>
                                <textarea
                                    id="delegate-instruction"
                                    value={instruction}
                                    onChange={(event) =>
                                        setInstruction(event.target.value)
                                    }
                                    onKeyDown={onInstructionKeyDown}
                                    rows={3}
                                    placeholder="e.g. Research AI automation opportunities for schools and estimate the opportunity…"
                                    className="input resize-none leading-relaxed"
                                />
                                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="max-w-[230px] text-[11px] leading-relaxed text-dim">
                                        Dian plans, delegates to the team, and
                                        reports back for your approval.
                                    </p>
                                    <button
                                        type="submit"
                                        className="btn btn-primary w-full sm:w-auto"
                                        disabled={!instruction.trim()}
                                    >
                                        <Send size={14} />
                                        Delegate
                                    </button>
                                </div>
                            </form>
                        </div>
                    </section>

                    <section
                        aria-labelledby="activity-title"
                        className="panel animate-rise flex min-h-0 flex-1 flex-col p-5 [animation-delay:200ms]"
                    >
                        <div className="flex items-center justify-between">
                            <h2
                                id="activity-title"
                                className="font-display text-lg font-semibold tracking-[-0.025em] text-white"
                            >
                                Recent Activities
                            </h2>
                            <span className="font-mono text-[9.5px] tracking-[0.14em] text-dim uppercase">
                                Live log
                            </span>
                        </div>
                        <ol className="mt-4 space-y-1">
                            {state.activities.slice(0, 6).map((item, index) => {
                                const style = activityStyle[item.kind];
                                const Icon = style.icon;
                                return (
                                    <li
                                        key={item.id}
                                        className="relative flex gap-3 rounded-xl px-1 py-2"
                                    >
                                        {index <
                                            Math.min(
                                                state.activities.length,
                                                6,
                                            ) -
                                                1 && (
                                            <span
                                                className="absolute top-10 left-[17px] h-[calc(100%-18px)] w-px bg-white/[0.06]"
                                                aria-hidden="true"
                                            />
                                        )}
                                        <span
                                            className={cn(
                                                'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border',
                                                style.tone,
                                            )}
                                        >
                                            <Icon size={14} />
                                        </span>
                                        <div className="min-w-0 pt-0.5">
                                            <p className="text-[12.5px] leading-snug font-medium text-[#dbe8fb]">
                                                {item.text}
                                            </p>
                                            <p className="mt-1 font-mono text-[9.5px] tracking-[0.08em] text-dim uppercase">
                                                {item.context} · {item.time}
                                            </p>
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                </div>
            </div>

            <section
                aria-labelledby="employees-title"
                className="animate-rise [animation-delay:240ms]"
            >
                <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                    <div>
                        <h2
                            id="employees-title"
                            className="font-display text-xl font-semibold tracking-[-0.03em] text-white"
                        >
                            AI Employees
                        </h2>
                        <p className="mt-1 text-[12.5px] text-dim">
                            {activeAgents} of {state.agents.length} active ·
                            select an agent to view their profile or send an
                            instruction.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => go('employees')}
                        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-electric-soft transition hover:text-white"
                    >
                        Manage team
                        <ArrowRight size={14} />
                    </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    {state.agents.map((agent, index) => {
                        const usage = Math.round(
                            (agent.monthlyDone /
                                Math.max(1, agent.monthlyTarget)) *
                                100,
                        );
                        return (
                            <button
                                key={agent.id}
                                type="button"
                                onClick={() => openAgent(agent.id)}
                                className="panel card-hover group relative overflow-hidden p-4 text-left"
                            >
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-x-0 top-0 h-px"
                                    style={{
                                        background: `linear-gradient(90deg, transparent, ${agent.accent}bb, transparent)`,
                                    }}
                                />
                                <div className="flex items-start justify-between gap-2">
                                    <AgentAvatar
                                        agent={agent}
                                        size="md"
                                        showStatus
                                    />
                                    <Pill
                                        tone={
                                            agent.status === 'active'
                                                ? 'mint'
                                                : 'amber'
                                        }
                                        dot
                                    >
                                        {agent.status === 'active'
                                            ? 'Active'
                                            : 'Paused'}
                                    </Pill>
                                </div>
                                <div className="mt-3.5">
                                    <div className="font-display text-[17px] font-semibold tracking-[-0.02em] text-white">
                                        {agent.name}
                                    </div>
                                    <div className="mt-0.5 text-[11.5px] text-mist">
                                        {agent.role}
                                    </div>
                                </div>
                                <p className="mt-3 line-clamp-2 min-h-[36px] text-[11.5px] leading-relaxed text-dim">
                                    {agent.focus}
                                </p>
                                <div className="mt-4 flex items-center justify-between text-[10.5px]">
                                    <span className="tabnum font-mono text-mist">
                                        {agent.monthlyDone}/
                                        {agent.monthlyTarget} tasks
                                    </span>
                                    <span className="tabnum font-mono text-dim">
                                        {usage}%
                                    </span>
                                </div>
                                <ProgressBar
                                    value={usage}
                                    tone={teamTone(index)}
                                    className="mt-2"
                                />
                                <span className="mt-3.5 flex items-center justify-between text-[11.5px] font-semibold text-electric-soft">
                                    <span className="opacity-0 transition-opacity group-hover:opacity-100">
                                        Open profile
                                    </span>
                                    <ArrowUpRight
                                        size={14}
                                        className="ml-auto transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                    />
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}

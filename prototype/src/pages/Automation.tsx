import { useEffect, useRef, useState } from 'react';
import {
    Clock,
    ExternalLink,
    Gauge,
    Layers,
    LoaderCircle,
    Play,
    Workflow as WorkflowIcon,
    Zap,
} from 'lucide-react';
import { cn } from '../cn';
import { useWorkforce } from '../store';
import type { Workflow } from '../types';
import { useUI } from '../ui-context';
import { PageHeader, Pill, ProgressBar, Switch } from '../components/ui';

function WorkflowCard({
    workflow,
    running,
    onRun,
}: {
    workflow: Workflow;
    running: boolean;
    onRun: () => void;
}) {
    const { dispatch } = useWorkforce();
    const { toast } = useUI();
    const active = workflow.status === 'active';

    function toggle(next: boolean) {
        dispatch({ type: 'TOGGLE_WORKFLOW', id: workflow.id });
        toast(
            next
                ? `“${workflow.name}” is active. Triggers will run again.`
                : `“${workflow.name}” paused. In-flight runs will finish, new triggers are blocked.`,
            next ? 'success' : 'warning',
        );
    }

    return (
        <article
            className={cn(
                'panel card-hover flex flex-col p-5 sm:p-6',
                !active && 'opacity-[0.86]',
                running && '!border-cyan/45',
            )}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3.5">
                    <span
                        className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] border',
                            active
                                ? 'border-violet/30 bg-violet/12 text-violet'
                                : 'border-white/10 bg-white/[0.04] text-dim',
                        )}
                    >
                        <WorkflowIcon size={18} />
                    </span>
                    <div className="min-w-0">
                        <h2 className="font-display text-[17px] leading-snug font-semibold tracking-[-0.022em] text-white">
                            {workflow.name}
                        </h2>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <Pill tone={active ? 'mint' : 'amber'} dot>
                                {active ? 'Active' : 'Paused'}
                            </Pill>
                            <span className="font-mono text-[9.5px] tracking-[0.1em] text-dim uppercase">
                                {workflow.nodes} nodes
                            </span>
                        </div>
                    </div>
                </div>
                <Switch
                    checked={active}
                    onChange={toggle}
                    label={`${active ? 'Pause' : 'Activate'} ${workflow.name}`}
                />
            </div>

            <p className="mt-4 text-[12.5px] leading-relaxed text-mist">
                {workflow.description}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.07] sm:grid-cols-4">
                <div className="bg-[#081a35] px-3 py-3">
                    <div className="flex items-center gap-1.5 font-mono text-[8.5px] tracking-[0.12em] text-dim uppercase">
                        <Zap size={11} />
                        Trigger
                    </div>
                    <div className="mt-1.5 text-[11.5px] leading-snug font-medium text-[#dbe8fb]">
                        {workflow.trigger}
                    </div>
                </div>
                <div className="bg-[#081a35] px-3 py-3">
                    <div className="flex items-center gap-1.5 font-mono text-[8.5px] tracking-[0.12em] text-dim uppercase">
                        <Clock size={11} />
                        Last run
                    </div>
                    <div className="tabnum mt-1.5 text-[11.5px] font-medium text-[#dbe8fb]">
                        {workflow.lastRun}
                    </div>
                </div>
                <div className="bg-[#081a35] px-3 py-3">
                    <div className="flex items-center gap-1.5 font-mono text-[8.5px] tracking-[0.12em] text-dim uppercase">
                        <Layers size={11} />
                        Runs today
                    </div>
                    <div className="tabnum mt-1.5 font-display text-[17px] leading-none font-semibold text-white">
                        {workflow.runsToday}
                    </div>
                </div>
                <div className="bg-[#081a35] px-3 py-3">
                    <div className="flex items-center gap-1.5 font-mono text-[8.5px] tracking-[0.12em] text-dim uppercase">
                        <Gauge size={11} />
                        Success
                    </div>
                    <div className="tabnum mt-1.5 font-display text-[17px] leading-none font-semibold text-white">
                        {workflow.successRate}%
                    </div>
                </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                    {running ? (
                        <div>
                            <div className="flex items-center gap-2 font-mono text-[9.5px] tracking-[0.12em] text-cyan uppercase">
                                <LoaderCircle
                                    size={12}
                                    className="animate-spin"
                                />
                                Running in n8n sandbox…
                            </div>
                            <div className="mt-2 h-1 w-full max-w-[190px] overflow-hidden rounded-full bg-white/[0.07]">
                                <div className="shimmer h-full w-full" />
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 font-mono text-[9.5px] tracking-[0.12em] text-dim uppercase">
                            <span
                                className={cn(
                                    'h-1.5 w-1.5 rounded-full',
                                    active
                                        ? 'bg-mint shadow-[0_0_9px_rgba(61,220,151,0.85)]'
                                        : 'bg-dim',
                                )}
                            />
                            {active
                                ? 'Listening for triggers · last result success'
                                : 'Paused · triggers will not fire'}
                        </div>
                    )}
                </div>
                <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={onRun}
                    disabled={!active || running}
                    title={
                        !active
                            ? 'Activate this workflow before running it'
                            : undefined
                    }
                >
                    {running ? (
                        <LoaderCircle size={13} className="animate-spin" />
                    ) : (
                        <Play size={13} />
                    )}
                    {running ? 'Running…' : 'Run now'}
                </button>
            </div>
        </article>
    );
}

export function AutomationPage() {
    const { state, dispatch } = useWorkforce();
    const { toast } = useUI();
    const [runningIds, setRunningIds] = useState<string[]>([]);
    const timers = useRef<number[]>([]);

    useEffect(() => {
        return () => {
            timers.current.forEach((timer) => window.clearTimeout(timer));
        };
    }, []);

    const activeWorkflows = state.workflows.filter(
        (workflow) => workflow.status === 'active',
    );
    const runsToday = state.workflows.reduce(
        (sum, workflow) => sum + workflow.runsToday,
        0,
    );
    const avgSuccess = Math.round(
        state.workflows.reduce(
            (sum, workflow) => sum + workflow.successRate,
            0,
        ) / Math.max(1, state.workflows.length),
    );
    const totalNodes = state.workflows.reduce(
        (sum, workflow) => sum + workflow.nodes,
        0,
    );

    function runWorkflow(workflow: Workflow) {
        if (runningIds.includes(workflow.id) || workflow.status !== 'active')
            return;
        setRunningIds((ids) => [...ids, workflow.id]);
        const timer = window.setTimeout(() => {
            setRunningIds((ids) => ids.filter((id) => id !== workflow.id));
            dispatch({ type: 'RUN_WORKFLOW', id: workflow.id });
            toast(
                `“${workflow.name}” ran successfully in the n8n sandbox.`,
                'success',
            );
        }, 1200);
        timers.current.push(timer);
    }

    const stats = [
        {
            label: 'Active workflows',
            value: String(activeWorkflows.length),
            hint: `${state.workflows.length} total in workspace`,
        },
        {
            label: 'Runs today',
            value: String(runsToday),
            hint: 'Across all active workflows',
        },
        {
            label: 'Average success',
            value: `${avgSuccess}%`,
            hint: 'Trailing 30 days',
        },
        {
            label: 'Nodes in production',
            value: String(totalNodes),
            hint: 'Across 6 workflows',
        },
    ];

    return (
        <div className="mx-auto w-full max-w-[1480px] space-y-5 px-4 py-6 sm:px-6 sm:py-7 xl:px-8">
            <PageHeader
                eyebrow="Automation Center"
                title="Automation Center"
                description="The n8n workflows behind the workforce. See what is listening, pause a workflow instantly, or trigger a safe test run in the sandbox."
            >
                <Pill tone="violet" dot>
                    n8n · Sandbox
                </Pill>
                <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() =>
                        toast(
                            'Prototype: the n8n canvas opens in the full product.',
                            'info',
                        )
                    }
                >
                    Open n8n
                    <ExternalLink size={14} />
                </button>
            </PageHeader>

            <section
                aria-label="Automation summary"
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
                        <div className="metric-num mt-3 text-[34px] text-white">
                            {stat.value}
                        </div>
                        <div className="mt-2 text-[11px] text-dim">
                            {stat.hint}
                        </div>
                    </div>
                ))}
            </section>

            <section aria-label="Workflows" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="font-display text-xl font-semibold tracking-[-0.03em] text-white">
                            Workflows
                        </h2>
                        <p className="mt-1 text-[12.5px] text-dim">
                            Active status and run history are simulated in this
                            prototype.
                        </p>
                    </div>
                    <div className="hidden items-center gap-2 sm:flex">
                        <Pill tone="mint" dot>
                            {activeWorkflows.length} live
                        </Pill>
                        <Pill tone="slate">
                            {state.workflows.length - activeWorkflows.length}{' '}
                            paused
                        </Pill>
                    </div>
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                    {state.workflows.map((workflow) => (
                        <WorkflowCard
                            key={workflow.id}
                            workflow={workflow}
                            running={runningIds.includes(workflow.id)}
                            onRun={() => runWorkflow(workflow)}
                        />
                    ))}
                </div>
            </section>

            <div className="panel-soft flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-cyan/25 bg-cyan/10 text-cyan">
                        <WorkflowIcon size={15} />
                    </span>
                    <p className="text-[12px] leading-relaxed text-mist">
                        <span className="font-semibold text-white">
                            Guardrail:
                        </span>{' '}
                        workflows that contact clients, publish content, or
                        spend budget still hand off to the Approval Center
                        before executing the final step.
                    </p>
                </div>
                <div className="w-full shrink-0 sm:w-36">
                    <div className="mb-1.5 flex justify-between font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                        <span>Healthy</span>
                        <span>{avgSuccess}%</span>
                    </div>
                    <ProgressBar value={avgSuccess} tone="violet" />
                </div>
            </div>
        </div>
    );
}

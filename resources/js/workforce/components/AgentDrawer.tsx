import { useEffect, useState, type FormEvent } from 'react';
import { Check, Send, Sparkles } from 'lucide-react';
import { cn } from '../cn';
import { TASK_STATUS_LABELS, pct } from '../logic';
import { useWorkforce } from '../store';
import type { AgentId, TaskStatus } from '../types';
import { useUI } from '../ui-context';
import { AgentAvatar, Drawer, Pill, ProgressBar, Switch } from './ui';

const statusTone: Record<TaskStatus, 'slate' | 'blue' | 'amber' | 'mint'> = {
    backlog: 'slate',
    in_progress: 'blue',
    review: 'amber',
    completed: 'mint',
};

export function AgentDrawer({
    agentId,
    onClose,
}: {
    agentId: AgentId | null;
    onClose: () => void;
}) {
    const { state, dispatch } = useWorkforce();
    const { toast } = useUI();
    const [message, setMessage] = useState('');
    const agent = agentId
        ? state.agents.find((item) => item.id === agentId)
        : undefined;

    useEffect(() => {
        setMessage('');
    }, [agentId]);

    if (!agent) return null;

    const active = agent.status === 'active';
    const openTasks = state.tasks.filter(
        (task) => task.agentId === agent.id && task.status !== 'completed',
    );
    const doneTasks = state.tasks.filter(
        (task) => task.agentId === agent.id && task.status === 'completed',
    ).length;
    const usage = pct(agent.monthlyDone, agent.monthlyTarget);

    function toggleStatus(next: boolean) {
        dispatch({ type: 'TOGGLE_AGENT', id: agent!.id });
        toast(
            next
                ? `${agent!.name} is active again and can accept new work.`
                : `${agent!.name} paused. Existing work is held until reactivated.`,
            next ? 'success' : 'warning',
        );
    }

    function instruct(event: FormEvent) {
        event.preventDefault();
        const text = message.trim();
        if (!text || !active) return;
        dispatch({ type: 'INSTRUCT_AGENT', id: agent!.id, message: text });
        setMessage('');
        toast(
            `Instruction sent to ${agent!.name}. It is now tracked in Tasks & Projects.`,
            'success',
        );
    }

    return (
        <Drawer
            open
            eyebrow={`AI Employee · ${agent.department}`}
            onClose={onClose}
            width="sm:max-w-[546px]"
        >
            <div className="relative overflow-hidden border-b border-white/[0.07] p-5 sm:p-6">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-28 -right-24 h-64 w-64 rounded-full opacity-25 blur-3xl"
                    style={{ background: agent.accent }}
                />
                <div className="relative flex items-start gap-4">
                    <AgentAvatar agent={agent} size="xl" showStatus />
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-[28px] leading-none font-semibold tracking-[-0.035em] text-white">
                                {agent.name}
                            </h2>
                            <Pill tone={active ? 'mint' : 'amber'} dot>
                                {active ? 'Active' : 'Paused'}
                            </Pill>
                        </div>
                        <p className="mt-2 text-[14px] font-medium text-[#c6d8f5]">
                            {agent.role}
                        </p>
                        <p className="mt-1 font-mono text-[9.5px] tracking-[0.13em] text-dim uppercase">
                            Reports to Dian · {agent.department}
                        </p>
                    </div>
                </div>

                <p className="relative mt-4 text-[13px] leading-relaxed text-mist">
                    {agent.mandate}
                </p>

                <div className="panel-soft relative mt-4 flex items-center justify-between gap-4 px-3.5 py-3">
                    <div>
                        <div className="text-[12.5px] font-semibold text-white">
                            {active
                                ? 'Accepting new work'
                                : 'Paused by the Founder'}
                        </div>
                        <div className="mt-0.5 text-[11px] text-dim">
                            {active
                                ? 'Dian can route tasks here and you can send direct instructions.'
                                : 'No new tasks will be started until this agent is reactivated.'}
                        </div>
                    </div>
                    <Switch
                        checked={active}
                        onChange={toggleStatus}
                        label={`${active ? 'Pause' : 'Activate'} ${agent.name}`}
                    />
                </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
                <section aria-label="Agent performance">
                    <div className="grid grid-cols-3 gap-2.5">
                        <div className="panel-soft px-3 py-3">
                            <div className="font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                                Monthly tasks
                            </div>
                            <div className="tabnum mt-1.5 font-display text-[21px] leading-none font-semibold text-white">
                                {agent.monthlyDone}
                                <span className="text-[13px] font-normal text-dim">
                                    /{agent.monthlyTarget}
                                </span>
                            </div>
                        </div>
                        <div className="panel-soft px-3 py-3">
                            <div className="font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                                Quality
                            </div>
                            <div className="tabnum mt-1.5 font-display text-[21px] leading-none font-semibold text-white">
                                {agent.successRate}%
                            </div>
                        </div>
                        <div className="panel-soft px-3 py-3">
                            <div className="font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                                Autonomy
                            </div>
                            <div className="tabnum mt-1.5 font-display text-[21px] leading-none font-semibold text-white">
                                {agent.autonomy}%
                            </div>
                        </div>
                    </div>
                    <div className="mt-3">
                        <div className="flex items-center justify-between font-mono text-[9.5px] tracking-[0.1em] text-dim uppercase">
                            <span>Monthly target progress</span>
                            <span className="tabnum text-mist">{usage}%</span>
                        </div>
                        <ProgressBar
                            value={usage}
                            tone="blue"
                            className="mt-2"
                        />
                    </div>
                </section>

                <section
                    className="panel-soft p-4"
                    aria-labelledby="agent-focus-title"
                >
                    <div className="flex items-center gap-2 font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                        <Sparkles size={12} className="text-cyan" />
                        Current focus
                    </div>
                    <p
                        id="agent-focus-title"
                        className="mt-2 text-[13px] leading-relaxed font-medium text-[#e3eeff]"
                    >
                        {agent.focus}
                    </p>
                </section>

                <section aria-labelledby="agent-tasks-title">
                    <div className="flex items-center justify-between">
                        <h3
                            id="agent-tasks-title"
                            className="font-mono text-[9.5px] font-medium tracking-[0.14em] text-dim uppercase"
                        >
                            Assigned work
                        </h3>
                        <span className="font-mono text-[9.5px] text-dim">
                            {doneTasks} completed · {openTasks.length} open
                        </span>
                    </div>
                    {openTasks.length === 0 ? (
                        <p className="mt-3 rounded-xl border border-dashed border-white/[0.09] px-4 py-4 text-[12px] text-dim">
                            No open tasks assigned to {agent.name} right now.
                        </p>
                    ) : (
                        <ul className="mt-3 space-y-2">
                            {openTasks.slice(0, 5).map((task) => (
                                <li
                                    key={task.id}
                                    className="panel-soft flex items-start gap-3 px-3.5 py-3"
                                >
                                    <span
                                        className={cn(
                                            'mt-0.5 h-2 w-2 shrink-0 rounded-full',
                                            task.status === 'in_progress'
                                                ? 'bg-electric-soft shadow-[0_0_8px_rgba(111,157,255,0.9)]'
                                                : task.status === 'review'
                                                  ? 'bg-amber'
                                                  : 'bg-dim',
                                        )}
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="text-[12px] leading-snug font-medium text-[#dbe8fb]">
                                            {task.title}
                                        </div>
                                        <div className="mt-1 font-mono text-[9px] tracking-[0.08em] text-dim uppercase">
                                            {task.project} · Due {task.due}
                                        </div>
                                    </div>
                                    <Pill tone={statusTone[task.status]}>
                                        {TASK_STATUS_LABELS[task.status]}
                                    </Pill>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section aria-labelledby="agent-skills-title">
                    <h3
                        id="agent-skills-title"
                        className="font-mono text-[9.5px] font-medium tracking-[0.14em] text-dim uppercase"
                    >
                        Skills &amp; strengths
                    </h3>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {agent.skills.map((skill) => (
                            <span
                                key={skill}
                                className="chip !tracking-[0.02em]"
                            >
                                <Check size={11} className="text-cyan" />
                                {skill}
                            </span>
                        ))}
                    </div>
                </section>

                <section aria-labelledby="agent-instruction-title">
                    <h3
                        id="agent-instruction-title"
                        className="font-mono text-[9.5px] font-medium tracking-[0.14em] text-dim uppercase"
                    >
                        Send a direct instruction
                    </h3>
                    <form onSubmit={instruct} className="mt-2.5">
                        <label htmlFor="agent-instruction" className="sr-only">
                            Instruction for {agent.name}
                        </label>
                        <textarea
                            id="agent-instruction"
                            rows={3}
                            value={message}
                            onChange={(event) => setMessage(event.target.value)}
                            disabled={!active}
                            placeholder={
                                active
                                    ? `e.g. ${agent.name}, prepare a one-page brief on…`
                                    : `Activate ${agent.name} to send a new instruction.`
                            }
                            className="input resize-none disabled:cursor-not-allowed disabled:opacity-55"
                        />
                        <div className="mt-2.5 flex items-center justify-between gap-3">
                            <p className="text-[11px] leading-relaxed text-dim">
                                Creates a tracked task in{' '}
                                <span className="text-mist">
                                    Founder Requests
                                </span>
                                .
                            </p>
                            <button
                                type="submit"
                                className="btn btn-primary btn-sm"
                                disabled={!active || !message.trim()}
                            >
                                <Send size={13} />
                                Send instruction
                            </button>
                        </div>
                    </form>
                </section>
            </div>
        </Drawer>
    );
}

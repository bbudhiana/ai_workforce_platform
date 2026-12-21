import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
    Check,
    CircleCheck,
    Clock,
    Flag,
    FolderKanban,
    Sparkles,
    User,
} from 'lucide-react';
import { cn } from '../cn';
import { TASK_STATUS_LABELS, TASK_TRANSITIONS } from '../logic';
import { useWorkforce } from '../store';
import type { AgentId, TaskPriority, TaskStatus } from '../types';
import { useUI } from '../ui-context';
import { AgentAvatar, Drawer, Modal, Pill, type Tone } from './ui';

const priorityMeta: Record<TaskPriority, { label: string; tone: Tone }> = {
    high: { label: 'High', tone: 'rose' },
    medium: { label: 'Medium', tone: 'amber' },
    low: { label: 'Low', tone: 'slate' },
};

const statusTone: Record<TaskStatus, Tone> = {
    backlog: 'slate',
    in_progress: 'blue',
    review: 'amber',
    completed: 'mint',
};

const statusHint: Record<TaskStatus, string> = {
    backlog: 'Queued and waiting for the agent to pick it up.',
    in_progress: 'The agent is actively working on this task.',
    review: 'Work is ready for a quality check before it is recorded as complete.',
    completed:
        'Delivered and recorded. The agent’s monthly delivery count has been updated.',
};

const TASK_STATUSES: TaskStatus[] = [
    'backlog',
    'in_progress',
    'review',
    'completed',
];
const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

/** ISO date `days` after `iso`, used as the default due date. */
function isoPlusDays(iso: string, days: number) {
    const date = new Date(`${iso}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

export function TaskModal({
    open,
    onClose,
    presetAgentId,
}: {
    open: boolean;
    onClose: () => void;
    presetAgentId?: AgentId;
}) {
    const { state, dispatch } = useWorkforce();
    const { toast } = useUI();
    const projects = useMemo(() => {
        const names = Array.from(
            new Set(state.tasks.map((task) => task.project)),
        );
        return names.includes('Founder Requests')
            ? names
            : ['Founder Requests', ...names];
    }, [state.tasks]);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [agentId, setAgentId] = useState<AgentId>(presetAgentId ?? 'dian');
    const [project, setProject] = useState('Founder Requests');
    const [priority, setPriority] = useState<TaskPriority>('high');
    const defaultDue = isoPlusDays(state.clock.iso, 7);
    const [due, setDue] = useState(defaultDue);

    useEffect(() => {
        if (!open) return;
        setTitle('');
        setDescription('');
        setAgentId(presetAgentId ?? 'dian');
        setProject('Founder Requests');
        setPriority('high');
        setDue(defaultDue);
    }, [open, presetAgentId, defaultDue]);

    function submit(event?: FormEvent) {
        event?.preventDefault();
        const cleanTitle = title.trim();
        if (!cleanTitle) {
            toast('Give the task a clear title first.', 'warning');
            return;
        }
        const agent = state.agents.find((item) => item.id === agentId);
        if (!agent) return;
        if (agent.status === 'paused') {
            toast(
                `${agent.name} is paused. Activate ${agent.name} before assigning new work.`,
                'warning',
            );
            return;
        }
        dispatch({
            type: 'ASSIGN_TASK',
            input: {
                title: cleanTitle,
                description:
                    description.trim() ||
                    'No extra brief was added. The agent will confirm scope before starting.',
                agentId,
                project,
                priority,
                due,
                status: 'backlog',
                source: 'founder',
            },
        });
        toast(
            `Task assigned to ${agent.name} and added to the backlog.`,
            'success',
        );
        onClose();
    }

    const selectedAgent = state.agents.find((item) => item.id === agentId);

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Assign new work"
            description="Give the task a clear outcome and owner. New tasks start in the backlog so nothing runs before you review the queue."
            onSubmit={submit}
            footer={
                <>
                    <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={onClose}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={!title.trim()}
                    >
                        <Check size={15} />
                        Assign task
                    </button>
                </>
            }
        >
            <div>
                <label htmlFor="task-title" className="field-label">
                    Task title
                </label>
                <input
                    id="task-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="e.g. Draft proposal for AI readiness assessment"
                    className="input"
                    autoFocus
                />
            </div>

            <div>
                <label htmlFor="task-description" className="field-label">
                    Brief{' '}
                    <span className="tracking-normal text-dim/70 normal-case">
                        (optional)
                    </span>
                </label>
                <textarea
                    id="task-description"
                    rows={3}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="What should good look like? Include constraints, sources, or a deadline…"
                    className="input resize-none"
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <label htmlFor="task-agent" className="field-label">
                        Assign to
                    </label>
                    <select
                        id="task-agent"
                        value={agentId}
                        onChange={(event) =>
                            setAgentId(event.target.value as AgentId)
                        }
                        className="input"
                    >
                        {state.agents.map((agent) => (
                            <option key={agent.id} value={agent.id}>
                                {agent.name} · {agent.role}
                                {agent.status === 'paused' ? ' (paused)' : ''}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="task-project" className="field-label">
                        Project
                    </label>
                    <select
                        id="task-project"
                        value={project}
                        onChange={(event) => setProject(event.target.value)}
                        className="input"
                    >
                        {projects.map((name) => (
                            <option key={name} value={name}>
                                {name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <span className="field-label">Priority</span>
                    <div
                        className="flex gap-1.5"
                        role="group"
                        aria-label="Priority"
                    >
                        {PRIORITIES.map((value) => {
                            const active = priority === value;
                            return (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setPriority(value)}
                                    className={cn(
                                        'flex-1 rounded-xl border px-2 py-2 text-[12px] font-semibold capitalize transition-colors',
                                        active
                                            ? value === 'high'
                                                ? 'border-rose/45 bg-rose/15 text-rose'
                                                : value === 'medium'
                                                  ? 'border-amber/45 bg-amber/15 text-amber'
                                                  : 'border-white/20 bg-white/[0.08] text-white'
                                            : 'border-white/[0.08] bg-white/[0.025] text-dim hover:text-white',
                                    )}
                                >
                                    {value}
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div>
                    <label htmlFor="task-due" className="field-label">
                        Due
                    </label>
                    <input
                        id="task-due"
                        type="date"
                        value={due}
                        onChange={(event) => setDue(event.target.value)}
                        className="input"
                    />
                </div>
            </div>

            {selectedAgent && (
                <div className="panel-soft flex items-center gap-3 px-3.5 py-3">
                    <AgentAvatar agent={selectedAgent} size="sm" showStatus />
                    <div className="min-w-0 flex-1">
                        <div className="text-[12px] font-semibold text-white">
                            {selectedAgent.name} · {selectedAgent.role}
                        </div>
                        <div className="truncate text-[11px] text-dim">
                            {selectedAgent.focus}
                        </div>
                    </div>
                    <Pill
                        tone={
                            selectedAgent.status === 'active' ? 'mint' : 'amber'
                        }
                        dot
                    >
                        {selectedAgent.status}
                    </Pill>
                </div>
            )}
        </Modal>
    );
}

export function TaskDrawer({
    taskId,
    onClose,
}: {
    taskId: string | null;
    onClose: () => void;
}) {
    const { state, dispatch } = useWorkforce();
    const { toast } = useUI();
    const [approvalNote, setApprovalNote] = useState('');
    useEffect(() => {
        setApprovalNote('');
    }, [taskId]);
    const task = taskId
        ? state.tasks.find((item) => item.id === taskId)
        : undefined;
    if (!task) return null;

    const agent = state.agents.find((item) => item.id === task.agentId);
    if (!agent) return null;
    const priority = priorityMeta[task.priority];

    function changeStatus(status: TaskStatus) {
        if (!task || !agent || task.status === status) return;
        if (!TASK_TRANSITIONS[task.status].includes(status)) {
            toast(
                `Tasks cannot move from ${TASK_STATUS_LABELS[task.status]} to ${TASK_STATUS_LABELS[status]}.`,
                'warning',
            );
            return;
        }
        dispatch({ type: 'SET_TASK_STATUS', id: task.id, status });
        toast(
            status === 'completed'
                ? `“${task.title.slice(0, 44)}${task.title.length > 44 ? '…' : ''}” marked complete. ${agent.name}’s monthly delivery count is updated.`
                : `Task moved to ${TASK_STATUS_LABELS[status]}.`,
            status === 'completed' ? 'success' : 'info',
        );
    }

    return (
        <Drawer
            open
            eyebrow={`Task · ${task.project}`}
            onClose={onClose}
            footer={
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={onClose}
                    >
                        Close
                    </button>
                    {task.status !== 'completed' && (
                        <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => {
                                dispatch({ type: 'RUN_TASK_AI', id: task.id });
                                toast(
                                    `${agent.name} is drafting a first pass. The result lands here in review.`,
                                    'info',
                                );
                            }}
                        >
                            <Sparkles size={15} />
                            Run with AI
                        </button>
                    )}
                    {task.status === 'completed' ? (
                        <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => changeStatus('in_progress')}
                        >
                            Reopen task
                        </button>
                    ) : (
                        TASK_TRANSITIONS[task.status].includes('completed') && (
                            <button
                                type="button"
                                className="btn btn-primary"
                                onClick={() => changeStatus('completed')}
                            >
                                <CircleCheck size={15} />
                                Mark as completed
                            </button>
                        )
                    )}
                </div>
            }
        >
            <div className="border-b border-white/[0.07] p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={statusTone[task.status]} dot>
                        {TASK_STATUS_LABELS[task.status]}
                    </Pill>
                    <Pill tone={priority.tone} dot>
                        {priority.label} priority
                    </Pill>
                    <span className="ml-auto font-mono text-[9.5px] tracking-[0.1em] text-dim uppercase">
                        {task.source === 'founder'
                            ? 'Founder request'
                            : 'Delegated by Dian'}
                    </span>
                </div>
                <h2 className="mt-4 font-display text-[24px] leading-[1.18] font-semibold tracking-[-0.032em] text-white">
                    {task.title}
                </h2>
                <p className="mt-3 text-[13px] leading-relaxed text-mist">
                    {task.description}
                </p>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
                <dl className="grid grid-cols-2 gap-2.5">
                    <div className="panel-soft px-3.5 py-3">
                        <dt className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                            <User size={11} />
                            Owner
                        </dt>
                        <dd className="mt-2 flex items-center gap-2.5">
                            <AgentAvatar agent={agent} size="sm" showStatus />
                            <span>
                                <span className="block text-[12.5px] font-semibold text-white">
                                    {agent.name}
                                </span>
                                <span className="block text-[10.5px] text-dim">
                                    {agent.role}
                                </span>
                            </span>
                        </dd>
                    </div>
                    <div className="panel-soft px-3.5 py-3">
                        <dt className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                            <FolderKanban size={11} />
                            Project
                        </dt>
                        <dd className="mt-2 text-[12.5px] leading-snug font-semibold text-white">
                            {task.project}
                        </dd>
                    </div>
                    <div className="panel-soft px-3.5 py-3">
                        <dt className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                            <Clock size={11} />
                            Due
                        </dt>
                        <dd className="mt-2 text-[12.5px] font-semibold text-white">
                            {task.due}
                        </dd>
                    </div>
                    <div className="panel-soft px-3.5 py-3">
                        <dt className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                            <Flag size={11} />
                            Created
                        </dt>
                        <dd className="mt-2 text-[12.5px] font-semibold text-white">
                            {task.createdAt}
                        </dd>
                    </div>
                </dl>

                <section aria-labelledby="task-status-title">
                    <h3
                        id="task-status-title"
                        className="font-mono text-[9.5px] font-medium tracking-[0.14em] text-dim uppercase"
                    >
                        Update status
                    </h3>
                    <div
                        className="mt-2.5 grid grid-cols-2 gap-2"
                        role="group"
                        aria-label="Task status"
                    >
                        {TASK_STATUSES.map((status) => {
                            const active = task.status === status;
                            const allowed =
                                active ||
                                TASK_TRANSITIONS[task.status].includes(status);
                            return (
                                <button
                                    key={status}
                                    type="button"
                                    aria-pressed={active}
                                    disabled={!allowed}
                                    onClick={() => changeStatus(status)}
                                    className={cn(
                                        'rounded-xl border px-3 py-2.5 text-left text-[12px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-35',
                                        active
                                            ? 'border-electric/55 bg-electric/18 text-white'
                                            : 'border-white/[0.08] bg-white/[0.025] text-mist hover:border-white/15 hover:text-white',
                                    )}
                                >
                                    {TASK_STATUS_LABELS[status]}
                                </button>
                            );
                        })}
                    </div>
                    <p className="mt-2.5 text-[11.5px] leading-relaxed text-dim">
                        {statusHint[task.status]}
                    </p>
                </section>

                <section className="panel-soft p-4">
                    <div className="font-mono text-[9px] tracking-[0.13em] text-dim uppercase">
                        Agent focus
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#dbe8fb]">
                        {agent.focus}
                    </p>
                </section>

                {task.ai && (
                    <section
                        aria-labelledby="task-ai-title"
                        className="panel-soft p-4"
                    >
                        <div className="flex flex-wrap items-center gap-2">
                            <h3
                                id="task-ai-title"
                                className="font-mono text-[9px] tracking-[0.13em] text-dim uppercase"
                            >
                                AI deliverable
                            </h3>
                            <Pill
                                tone={
                                    task.ai.status === 'failed'
                                        ? 'rose'
                                        : task.ai.status === 'succeeded'
                                          ? 'mint'
                                          : 'cyan'
                                }
                                dot
                            >
                                {task.ai.status}
                            </Pill>
                            <span className="ml-auto font-mono text-[9px] tracking-[0.1em] text-dim uppercase">
                                {task.ai.model ?? task.ai.driver}
                                {task.ai.finishedAt
                                    ? ` · ${task.ai.finishedAt}`
                                    : ''}
                            </span>
                        </div>
                        {task.ai.error ? (
                            <p className="mt-2.5 text-[12px] leading-relaxed text-rose">
                                {task.ai.error}
                            </p>
                        ) : task.ai.outputHtml ? (
                            <div
                                className="md mt-2.5 space-y-2"
                                dangerouslySetInnerHTML={{
                                    __html: task.ai.outputHtml,
                                }}
                            />
                        ) : (
                            <p className="mt-2.5 text-[12px] leading-relaxed text-dim">
                                {agent.name} is working on this. The draft will
                                appear here when the run finishes.
                            </p>
                        )}
                    </section>
                )}

                {(task.ai?.outputHtml || task.status === 'review') && (
                    <section className="panel-soft p-4">
                        <h3 className="font-mono text-[9px] tracking-[0.13em] text-dim uppercase">
                            Request Founder approval to send
                        </h3>
                        <p className="mt-2 text-[11.5px] leading-relaxed text-dim">
                            Sends this draft to the Approval Center. Nothing is
                            sent externally until you approve it.
                        </p>
                        <textarea
                            value={approvalNote}
                            onChange={(event) =>
                                setApprovalNote(event.target.value)
                            }
                            rows={2}
                            placeholder="Note for the approval (e.g. “Isi sudah oke, boleh dikirim sebagai email keluar.”)"
                            className="input mt-3 resize-none"
                        />
                        <button
                            type="button"
                            className="btn btn-primary mt-3 w-full"
                            onClick={() => {
                                dispatch({
                                    type: 'REQUEST_TASK_APPROVAL',
                                    id: task.id,
                                    note: approvalNote.trim() || undefined,
                                });
                                setApprovalNote('');
                                toast(
                                    'Approval request sent to the Approval Center.',
                                    'success',
                                );
                            }}
                        >
                            Request send approval
                        </button>
                    </section>
                )}
            </div>
        </Drawer>
    );
}

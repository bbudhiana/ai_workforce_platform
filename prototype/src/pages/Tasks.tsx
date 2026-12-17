import { useMemo, useState } from 'react';
import {
    ArrowUpRight,
    ChevronRight,
    ListChecks,
    Plus,
    Search,
    X,
} from 'lucide-react';
import { cn } from '../cn';
import { TASK_STATUS_LABELS } from '../logic';
import { useWorkforce } from '../store';
import type { TaskPriority, TaskStatus } from '../types';
import { useUI } from '../ui-context';
import {
    AgentAvatar,
    EmptyState,
    PageHeader,
    Pill,
    ProgressBar,
    type Tone,
} from '../components/ui';

const STATUS_FILTERS: Array<{ value: 'all' | TaskStatus; label: string }> = [
    { value: 'all', label: 'All tasks' },
    { value: 'backlog', label: 'Backlog' },
    { value: 'in_progress', label: 'In progress' },
    { value: 'review', label: 'In review' },
    { value: 'completed', label: 'Completed' },
];

const priorityMeta: Record<TaskPriority, { label: string; tone: Tone }> = {
    high: { label: 'High', tone: 'rose' },
    medium: { label: 'Medium', tone: 'amber' },
    low: { label: 'Low', tone: 'slate' },
};

const statusTone: Record<TaskStatus, string> = {
    backlog: 'border-white/10 bg-white/[0.04] text-mist',
    in_progress: 'border-electric/40 bg-electric/10 text-[#a9c3ff]',
    review: 'border-amber/30 bg-amber/10 text-amber',
    completed: 'border-mint/30 bg-mint/10 text-mint',
};

const TASK_STATUSES: TaskStatus[] = [
    'backlog',
    'in_progress',
    'review',
    'completed',
];

function projectProgress(tasks: Array<{ status: TaskStatus }>) {
    if (tasks.length === 0) return 0;
    const weight: Record<TaskStatus, number> = {
        backlog: 0,
        in_progress: 0.35,
        review: 0.65,
        completed: 1,
    };
    return Math.round(
        (tasks.reduce((sum, task) => sum + weight[task.status], 0) /
            tasks.length) *
            100,
    );
}

export function TasksPage() {
    const { state, dispatch } = useWorkforce();
    const { openTask, openNewTask, toast } = useUI();
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
    const [agentFilter, setAgentFilter] = useState('all');
    const [projectFilter, setProjectFilter] = useState('all');

    const projects = useMemo(() => {
        const names = Array.from(
            new Set(state.tasks.map((task) => task.project)),
        );
        return names.map((name) => {
            const tasks = state.tasks.filter((task) => task.project === name);
            return {
                name,
                tasks,
                progress: projectProgress(tasks),
                delivered: tasks.filter((task) => task.status === 'completed')
                    .length,
            };
        });
    }, [state.tasks]);

    const query = search.trim().toLowerCase();
    const baseTasks = state.tasks.filter((task) => {
        const matchesQuery =
            !query ||
            task.title.toLowerCase().includes(query) ||
            task.project.toLowerCase().includes(query) ||
            task.description.toLowerCase().includes(query);
        const matchesAgent =
            agentFilter === 'all' || task.agentId === agentFilter;
        const matchesProject =
            projectFilter === 'all' || task.project === projectFilter;
        return matchesQuery && matchesAgent && matchesProject;
    });

    const counts = {
        all: baseTasks.length,
        backlog: baseTasks.filter((task) => task.status === 'backlog').length,
        in_progress: baseTasks.filter((task) => task.status === 'in_progress')
            .length,
        review: baseTasks.filter((task) => task.status === 'review').length,
        completed: baseTasks.filter((task) => task.status === 'completed')
            .length,
    };

    const visibleTasks = baseTasks.filter(
        (task) => statusFilter === 'all' || task.status === statusFilter,
    );
    const hasFilters =
        Boolean(query) ||
        statusFilter !== 'all' ||
        agentFilter !== 'all' ||
        projectFilter !== 'all';

    function clearFilters() {
        setSearch('');
        setStatusFilter('all');
        setAgentFilter('all');
        setProjectFilter('all');
    }

    function changeStatus(id: string, status: TaskStatus) {
        const task = state.tasks.find((item) => item.id === id);
        const agent = state.agents.find((item) => item.id === task?.agentId);
        if (!task || !agent) return;
        dispatch({ type: 'SET_TASK_STATUS', id, status });
        toast(
            status === 'completed'
                ? `${agent.name} completed “${task.title.slice(0, 42)}${task.title.length > 42 ? '…' : ''}”.`
                : `Status changed to ${TASK_STATUS_LABELS[status]}.`,
            status === 'completed' ? 'success' : 'info',
        );
    }

    return (
        <div className="mx-auto w-full max-w-[1480px] space-y-5 px-4 py-6 sm:px-6 sm:py-7 xl:px-8">
            <PageHeader
                eyebrow="Tasks & Projects"
                title="Tasks & Projects"
                description="Every Founder instruction becomes tracked work. Filter by project, owner, or stage, then move tasks forward as deliverables land."
            >
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => openNewTask()}
                >
                    <Plus size={16} />
                    New task
                </button>
            </PageHeader>

            <section
                aria-label="Projects"
                className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
                {projects.map((project, index) => {
                    const selected = projectFilter === project.name;
                    const tone = (['blue', 'cyan', 'violet', 'amber'] as const)[
                        index % 4
                    ];
                    return (
                        <button
                            key={project.name}
                            type="button"
                            onClick={() =>
                                setProjectFilter(
                                    selected ? 'all' : project.name,
                                )
                            }
                            aria-pressed={selected}
                            className={cn(
                                'panel card-hover group p-4 text-left',
                                selected &&
                                    '!border-electric/60 !bg-[linear-gradient(180deg,rgba(20,52,102,0.9),rgba(8,24,50,0.94))]',
                            )}
                        >
                            <div className="flex items-start justify-between gap-2">
                                <span className="font-mono text-[9px] tracking-[0.16em] text-dim uppercase">
                                    Project
                                </span>
                                <span
                                    className={cn(
                                        'flex h-6 w-6 items-center justify-center rounded-lg border text-dim transition',
                                        selected
                                            ? 'border-cyan/40 bg-cyan/10 text-cyan'
                                            : 'border-white/10 bg-white/[0.03] group-hover:border-electric/40 group-hover:text-electric-soft',
                                    )}
                                >
                                    {selected ? (
                                        <X size={13} />
                                    ) : (
                                        <ArrowUpRight size={13} />
                                    )}
                                </span>
                            </div>
                            <div className="mt-2.5 line-clamp-1 font-display text-[15px] font-semibold tracking-[-0.02em] text-white">
                                {project.name}
                            </div>
                            <div className="mt-1 font-mono text-[10px] text-dim">
                                {project.tasks.length} tasks ·{' '}
                                {project.delivered} completed
                            </div>
                            <div className="mt-3.5 flex items-center gap-3">
                                <ProgressBar
                                    value={project.progress}
                                    tone={tone}
                                    className="flex-1"
                                />
                                <span className="tabnum font-mono text-[10px] text-mist">
                                    {project.progress}%
                                </span>
                            </div>
                        </button>
                    );
                })}
            </section>

            <section
                aria-label="Task filters"
                className="panel flex flex-col gap-3 p-4 xl:flex-row xl:items-center"
            >
                <div className="relative min-w-0 flex-1 xl:max-w-xs">
                    <Search
                        size={15}
                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-dim"
                    />
                    <label htmlFor="task-search" className="sr-only">
                        Search tasks
                    </label>
                    <input
                        id="task-search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search tasks or projects…"
                        className="input !pl-9"
                    />
                </div>

                <div
                    className="flex flex-wrap gap-1.5"
                    role="group"
                    aria-label="Filter by status"
                >
                    {STATUS_FILTERS.map((filter) => {
                        const active = statusFilter === filter.value;
                        return (
                            <button
                                key={filter.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setStatusFilter(filter.value)}
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-medium transition-colors',
                                    active
                                        ? 'border-electric/55 bg-electric/20 text-white'
                                        : 'border-white/[0.08] bg-white/[0.025] text-mist hover:border-white/15 hover:text-white',
                                )}
                            >
                                {filter.label}
                                <span
                                    className={cn(
                                        'tabnum font-mono text-[10px]',
                                        active
                                            ? 'text-electric-soft'
                                            : 'text-dim',
                                    )}
                                >
                                    {counts[filter.value]}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2 xl:ml-auto">
                    <label htmlFor="task-agent-filter" className="sr-only">
                        Filter by agent
                    </label>
                    <select
                        id="task-agent-filter"
                        value={agentFilter}
                        onChange={(event) => setAgentFilter(event.target.value)}
                        className="input !h-9 !w-auto min-w-[142px] !py-0 !text-[12px]"
                    >
                        <option value="all">All agents</option>
                        {state.agents.map((agent) => (
                            <option key={agent.id} value={agent.id}>
                                {agent.name} · {agent.role}
                            </option>
                        ))}
                    </select>
                    {hasFilters && (
                        <button
                            type="button"
                            className="btn btn-quiet btn-sm !px-2.5"
                            onClick={clearFilters}
                        >
                            Clear
                        </button>
                    )}
                </div>
            </section>

            <section
                aria-label="Task list"
                className="panel overflow-hidden p-0"
            >
                <div className="hidden grid-cols-[minmax(0,2.3fr)_minmax(120px,0.9fr)_82px_142px_62px_24px] items-center gap-4 border-b border-white/[0.07] px-5 py-3 font-mono text-[9.5px] font-medium tracking-[0.14em] text-dim uppercase lg:grid">
                    <span>Task</span>
                    <span>Owner</span>
                    <span>Priority</span>
                    <span>Status</span>
                    <span>Due</span>
                    <span className="sr-only">Open</span>
                </div>

                {visibleTasks.length === 0 ? (
                    <EmptyState
                        icon={<ListChecks size={20} />}
                        title="No tasks match these filters"
                        body="Try a different status, agent, or project. You can also clear everything and start from the full task list."
                        action={
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={clearFilters}
                            >
                                Clear filters
                            </button>
                        }
                    />
                ) : (
                    <ul className="divide-y divide-white/[0.055]">
                        {visibleTasks.map((task) => {
                            const agent = state.agents.find(
                                (item) => item.id === task.agentId,
                            );
                            if (!agent) return null;
                            const priority = priorityMeta[task.priority];
                            return (
                                <li
                                    key={task.id}
                                    className="grid gap-3 px-4 py-4 transition-colors hover:bg-white/[0.022] sm:px-5 lg:grid-cols-[minmax(0,2.3fr)_minmax(120px,0.9fr)_82px_142px_62px_24px] lg:items-center lg:gap-4"
                                >
                                    <div className="min-w-0">
                                        <button
                                            type="button"
                                            onClick={() => openTask(task.id)}
                                            className="text-left font-display text-[14.5px] leading-snug font-medium tracking-[-0.012em] text-[#e8f1ff] transition-colors hover:text-electric-soft"
                                        >
                                            {task.title}
                                        </button>
                                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9.5px] tracking-[0.08em] text-dim uppercase">
                                            <span>{task.project}</span>
                                            <span className="text-dim/40">
                                                ·
                                            </span>
                                            <span>
                                                {task.source === 'founder'
                                                    ? 'Founder request'
                                                    : 'Agent task'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <AgentAvatar agent={agent} size="sm" />
                                        <div className="min-w-0">
                                            <div className="text-[12.5px] font-medium text-[#dbe8fb]">
                                                {agent.name}
                                            </div>
                                            <div className="truncate text-[10.5px] text-dim">
                                                {agent.role}
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <Pill tone={priority.tone} dot>
                                            {priority.label}
                                        </Pill>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor={`status-${task.id}`}
                                            className="sr-only"
                                        >
                                            Status for {task.title}
                                        </label>
                                        <select
                                            id={`status-${task.id}`}
                                            value={task.status}
                                            onChange={(event) =>
                                                changeStatus(
                                                    task.id,
                                                    event.target
                                                        .value as TaskStatus,
                                                )
                                            }
                                            className={cn(
                                                'input !h-8 !w-full !rounded-lg !py-0 !pr-7 !pl-2.5 !text-[11.5px] !font-semibold',
                                                statusTone[task.status],
                                            )}
                                        >
                                            {TASK_STATUSES.map((status) => (
                                                <option
                                                    key={status}
                                                    value={status}
                                                    className="bg-[#07152b] text-white"
                                                >
                                                    {TASK_STATUS_LABELS[status]}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="tabnum font-mono text-[11px] text-mist">
                                        {task.due}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => openTask(task.id)}
                                        aria-label={`Open details for ${task.title}`}
                                        className="hidden h-7 w-7 items-center justify-center rounded-lg text-dim transition hover:bg-white/[0.06] hover:text-white lg:flex"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] px-4 py-3 text-[11px] text-dim sm:px-5">
                    <span>
                        Showing{' '}
                        <span className="tabnum font-mono text-mist">
                            {visibleTasks.length}
                        </span>{' '}
                        of{' '}
                        <span className="tabnum font-mono text-mist">
                            {state.tasks.length}
                        </span>{' '}
                        tasks
                    </span>
                    <span className="font-mono text-[9.5px] tracking-[0.12em] uppercase">
                        {counts.in_progress} executing · {counts.review} in
                        review · {counts.completed} completed
                    </span>
                </div>
            </section>
        </div>
    );
}

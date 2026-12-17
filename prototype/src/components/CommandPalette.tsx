import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
} from 'react';
import {
    ArrowUp,
    ArrowDown,
    BookOpen,
    CornerDownLeft,
    FileText,
    Handshake,
    ListChecks,
    Search,
    ShieldCheck,
} from 'lucide-react';
import { cn } from '../cn';
import { useBodyLock, useEscape } from '../hooks';
import { LEAD_LABELS, TASK_STATUS_LABELS, formatRpJt } from '../logic';
import { NAV_ITEMS } from '../nav';
import { useWorkforce } from '../store';
import type { Agent } from '../types';
import { useUI } from '../ui-context';
import { AgentAvatar } from './ui';

interface PaletteItem {
    key: string;
    group: string;
    title: string;
    subtitle: string;
    icon: typeof Search;
    agent?: Agent;
    run: () => void;
}

export function CommandPalette({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const { state } = useWorkforce();
    const { navigate, openAgent, openTask, openDoc } = useUI();
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    useEscape(open, onClose);
    useBodyLock(open);

    useEffect(() => {
        if (!open) return;
        setQuery('');
        setActiveIndex(0);
        const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
        return () => window.clearTimeout(timer);
    }, [open]);

    const allItems = useMemo<PaletteItem[]>(() => {
        const pages: PaletteItem[] = NAV_ITEMS.map((item) => ({
            key: `page-${item.id}`,
            group: 'Pages',
            title: item.label,
            subtitle: item.description,
            icon: item.icon,
            run: () => navigate(item.id),
        }));

        const agents: PaletteItem[] = state.agents.map((agent) => ({
            key: `agent-${agent.id}`,
            group: 'AI Employees',
            title: `${agent.name} · ${agent.role}`,
            subtitle: `${agent.status === 'active' ? 'Active' : 'Paused'} · ${agent.focus}`,
            icon: Handshake,
            agent,
            run: () => openAgent(agent.id),
        }));

        const tasks: PaletteItem[] = state.tasks.map((task) => {
            const owner = state.agents.find(
                (agent) => agent.id === task.agentId,
            );
            return {
                key: `task-${task.id}`,
                group: 'Tasks',
                title: task.title,
                subtitle: `${task.project} · ${owner?.name ?? 'Unassigned'} · ${TASK_STATUS_LABELS[task.status]}`,
                icon: ListChecks,
                run: () => openTask(task.id),
            };
        });

        const approvals: PaletteItem[] = state.approvals.map((approval) => {
            const requester = state.agents.find(
                (agent) => agent.id === approval.requestedBy,
            );
            return {
                key: `approval-${approval.id}`,
                group: 'Approvals',
                title: approval.title,
                subtitle: `${approval.status} · ${approval.category} · ${requester?.name ?? 'Agent'}`,
                icon: ShieldCheck,
                run: () => navigate('approvals'),
            };
        });

        const docs: PaletteItem[] = state.docs.map((doc) => ({
            key: `doc-${doc.id}`,
            group: 'Knowledge Hub',
            title: doc.title,
            subtitle: `${doc.category} · Updated ${doc.updated} · ${doc.readMinutes} min read`,
            icon: BookOpen,
            run: () => openDoc(doc.id),
        }));

        const leads: PaletteItem[] = state.leads.map((lead) => ({
            key: `lead-${lead.id}`,
            group: 'Leads',
            title: lead.company,
            subtitle: `${LEAD_LABELS[lead.stage]} · ${formatRpJt(lead.value)} · ${lead.contact}`,
            icon: FileText,
            run: () => navigate('crm'),
        }));

        return [...pages, ...agents, ...tasks, ...approvals, ...docs, ...leads];
    }, [state, navigate, openAgent, openTask, openDoc]);

    const items = useMemo(() => {
        const q = query.trim().toLowerCase();
        const source = q
            ? allItems.filter((item) =>
                  `${item.title} ${item.subtitle}`.toLowerCase().includes(q),
              )
            : allItems.filter(
                  (item) =>
                      item.group === 'Pages' || item.group === 'AI Employees',
              );
        return source.slice(0, 24);
    }, [allItems, query]);

    useEffect(() => {
        setActiveIndex(0);
    }, [query]);

    useEffect(() => {
        const active = listRef.current?.querySelector<HTMLElement>(
            '[data-active="true"]',
        );
        active?.scrollIntoView({ block: 'nearest' });
    }, [activeIndex, items.length]);

    if (!open) return null;

    function choose(item: PaletteItem | undefined) {
        if (!item) return;
        item.run();
        onClose();
    }

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActiveIndex((index) =>
                items.length === 0 ? 0 : (index + 1) % items.length,
            );
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActiveIndex((index) =>
                items.length === 0
                    ? 0
                    : (index - 1 + items.length) % items.length,
            );
        } else if (event.key === 'Enter') {
            event.preventDefault();
            choose(items[activeIndex]);
        }
    }

    const groups = Array.from(new Set(items.map((item) => item.group)));
    let flatIndex = -1;

    return (
        <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[8vh] sm:pt-[12vh]">
            <button
                type="button"
                tabIndex={-1}
                aria-label="Close search"
                className="animate-fade fixed inset-0 cursor-default bg-[#020712]/82 backdrop-blur-md"
                onClick={onClose}
            />
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Search and jump to"
                className="panel animate-modal relative z-10 flex max-h-[76vh] w-full max-w-[660px] flex-col overflow-hidden !rounded-[22px] p-0"
            >
                <div className="flex items-center gap-3 border-b border-white/[0.07] px-4 py-3.5">
                    <Search size={17} className="shrink-0 text-cyan" />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={onKeyDown}
                        placeholder="Search pages, agents, tasks, approvals, docs…"
                        aria-label="Search pages, agents, tasks, approvals, and documents"
                        className="min-w-0 flex-1 bg-transparent text-[14px] text-white outline-none placeholder:text-dim"
                    />
                    <kbd className="hidden rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9px] text-mist sm:inline">
                        ESC
                    </kbd>
                </div>

                <div
                    ref={listRef}
                    className="min-h-0 flex-1 overflow-y-auto px-2 py-2"
                >
                    {items.length === 0 ? (
                        <div className="px-5 py-12 text-center">
                            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-electric/25 bg-electric/10 text-electric-soft">
                                <Search size={19} />
                            </div>
                            <p className="mt-3 font-display text-[16px] font-semibold text-white">
                                No matches for “{query.trim()}”
                            </p>
                            <p className="mt-1 text-[12px] leading-relaxed text-dim">
                                Try an agent name, a project, a task title, or a
                                page like “Approvals”.
                            </p>
                        </div>
                    ) : (
                        groups.map((group) => (
                            <div key={group} className="mb-1">
                                <div className="px-3 pt-2.5 pb-1 font-mono text-[9px] font-medium tracking-[0.16em] text-dim uppercase">
                                    {group}
                                </div>
                                {items
                                    .filter((item) => item.group === group)
                                    .map((item) => {
                                        flatIndex += 1;
                                        const index = flatIndex;
                                        const active = index === activeIndex;
                                        const Icon = item.icon;
                                        return (
                                            <button
                                                key={item.key}
                                                type="button"
                                                data-active={active}
                                                onMouseEnter={() =>
                                                    setActiveIndex(index)
                                                }
                                                onClick={() => choose(item)}
                                                className={cn(
                                                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                                                    active
                                                        ? 'bg-electric/18'
                                                        : 'hover:bg-white/[0.035]',
                                                )}
                                            >
                                                {item.agent ? (
                                                    <AgentAvatar
                                                        agent={item.agent}
                                                        size="sm"
                                                        showStatus
                                                    />
                                                ) : (
                                                    <span
                                                        className={cn(
                                                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border',
                                                            active
                                                                ? 'border-electric/40 bg-electric/15 text-electric-soft'
                                                                : 'border-white/10 bg-white/[0.035] text-dim',
                                                        )}
                                                    >
                                                        <Icon size={15} />
                                                    </span>
                                                )}
                                                <span className="min-w-0 flex-1">
                                                    <span
                                                        className={cn(
                                                            'block truncate text-[13px] font-semibold',
                                                            active
                                                                ? 'text-white'
                                                                : 'text-[#dbe8fb]',
                                                        )}
                                                    >
                                                        {item.title}
                                                    </span>
                                                    <span className="mt-0.5 block truncate text-[11px] text-dim">
                                                        {item.subtitle}
                                                    </span>
                                                </span>
                                                {active && (
                                                    <CornerDownLeft
                                                        size={14}
                                                        className="shrink-0 text-electric-soft"
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                            </div>
                        ))
                    )}
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-2.5 font-mono text-[9px] tracking-[0.1em] text-dim uppercase">
                    <span className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                            <ArrowUp size={11} />
                            <ArrowDown size={11} />
                            navigate
                        </span>
                        <span className="flex items-center gap-1">
                            <CornerDownLeft size={11} />
                            open
                        </span>
                    </span>
                    <span>{items.length} results</span>
                </div>
            </div>
        </div>
    );
}

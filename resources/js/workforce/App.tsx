import { router } from '@inertiajs/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    CircleCheck,
    CircleX,
    Info,
    TriangleExclamationPoint,
    X,
} from 'lucide-react';
import { cn } from './cn';
import { echo } from '@/echo';
import { useBodyLock } from './hooks';
import { AgentDrawer } from './components/AgentDrawer';
import { CommandPalette } from './components/CommandPalette';
import { DocDrawer, NewDocModal } from './components/KnowledgeOverlays';
import { LeadModal } from './components/LeadModal';
import { ContentDrawer, NewContentModal } from './components/MarketingOverlays';
import { DesktopSidebar, SidebarContent } from './components/Sidebar';
import { TaskDrawer, TaskModal } from './components/TaskOverlays';
import { Topbar } from './components/Topbar';
import { AnalyticsPage } from './pages/Analytics';
import { ApprovalsPage } from './pages/Approvals';
import { AutomationPage } from './pages/Automation';
import { CRMPage } from './pages/CRM';
import { EmployeesPage } from './pages/Employees';
import { KnowledgePage } from './pages/Knowledge';
import { MarketingPage } from './pages/Marketing';
import { OverviewPage } from './pages/Overview';
import { SettingsPage } from './pages/Settings';
import { TasksPage } from './pages/Tasks';
import { WorkforceProvider } from './store';
import type { AgentId, PageId, WorkforceState } from './types';
import { UIContext, type ToastTone, type UIContextValue } from './ui-context';

interface ToastItem {
    id: number;
    message: string;
    tone: ToastTone;
}

const toastStyles: Record<
    ToastTone,
    { border: string; icon: string; Icon: typeof Info }
> = {
    success: { border: 'border-mint/35', icon: 'text-mint', Icon: CircleCheck },
    info: {
        border: 'border-electric/40',
        icon: 'text-electric-soft',
        Icon: Info,
    },
    warning: {
        border: 'border-amber/35',
        icon: 'text-amber',
        Icon: TriangleExclamationPoint,
    },
    danger: { border: 'border-rose/35', icon: 'text-rose', Icon: CircleX },
};

function renderPage(page: PageId) {
    switch (page) {
        case 'overview':
            return <OverviewPage />;
        case 'employees':
            return <EmployeesPage />;
        case 'tasks':
            return <TasksPage />;
        case 'approvals':
            return <ApprovalsPage />;
        case 'automation':
            return <AutomationPage />;
        case 'knowledge':
            return <KnowledgePage />;
        case 'crm':
            return <CRMPage />;
        case 'marketing':
            return <MarketingPage />;
        case 'analytics':
            return <AnalyticsPage />;
        case 'settings':
            return <SettingsPage />;
    }
}

function Shell() {
    const [page, setPage] = useState<PageId>('overview');
    const [menuOpen, setMenuOpen] = useState(false);
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [agentId, setAgentId] = useState<AgentId | null>(null);
    const [taskId, setTaskId] = useState<string | null>(null);
    const [taskModal, setTaskModal] = useState<{
        open: boolean;
        preset?: AgentId;
    }>({ open: false });
    const [docId, setDocId] = useState<string | null>(null);
    const [newDocOpen, setNewDocOpen] = useState(false);
    const [contentId, setContentId] = useState<string | null>(null);
    const [newContentOpen, setNewContentOpen] = useState(false);
    const [newLeadOpen, setNewLeadOpen] = useState(false);
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const toastSequence = useRef(0);
    const toastTimers = useRef<number[]>([]);

    useBodyLock(menuOpen);

    const navigate = useCallback((next: PageId) => {
        setPage(next);
        window.scrollTo(0, 0);
    }, []);

    const toast = useCallback((message: string, tone: ToastTone = 'info') => {
        toastSequence.current += 1;
        const id = toastSequence.current;
        setToasts((current) => [...current.slice(-2), { id, message, tone }]);
        const timer = window.setTimeout(() => {
            setToasts((current) => current.filter((item) => item.id !== id));
        }, 4800);
        toastTimers.current.push(timer);
    }, []);

    useEffect(() => {
        return () =>
            toastTimers.current.forEach((timer) => window.clearTimeout(timer));
    }, []);

    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                setPaletteOpen((open) => !open);
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []);

    useEffect(() => {
        const handler = (event: Event) => {
            const detail = (
                event as CustomEvent<{ message: string; tone?: ToastTone }>
            ).detail;
            toast(detail.message, detail.tone ?? 'warning');
        };
        window.addEventListener('workforce-toast', handler);
        return () => window.removeEventListener('workforce-toast', handler);
    }, [toast]);

    const ui = useMemo<UIContextValue>(
        () => ({
            navigate,
            openAgent: (id) => setAgentId(id),
            openTask: (id) => setTaskId(id),
            openNewTask: (presetAgentId) =>
                setTaskModal({ open: true, preset: presetAgentId }),
            openDoc: (id) => setDocId(id),
            openNewDoc: () => setNewDocOpen(true),
            openContent: (id) => setContentId(id),
            openNewContent: () => setNewContentOpen(true),
            openNewLead: () => setNewLeadOpen(true),
            openPalette: () => setPaletteOpen(true),
            toast,
        }),
        [navigate, toast],
    );

    return (
        <UIContext.Provider value={ui}>
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] focus:rounded-xl focus:bg-electric focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
            >
                Skip to main content
            </a>

            <DesktopSidebar page={page} onNavigate={navigate} />

            {menuOpen && (
                <div className="fixed inset-0 z-[75] lg:hidden">
                    <button
                        type="button"
                        tabIndex={-1}
                        aria-label="Close navigation"
                        className="animate-fade absolute inset-0 cursor-default bg-[#020712]/80 backdrop-blur-sm"
                        onClick={() => setMenuOpen(false)}
                    />
                    <aside className="animate-sidebar relative h-full w-[min(88vw,304px)] border-r border-white/[0.08] bg-[#050f20] shadow-[24px_0_80px_-24px_rgba(0,0,0,0.9)]">
                        <SidebarContent
                            page={page}
                            onNavigate={navigate}
                            onClose={() => setMenuOpen(false)}
                        />
                    </aside>
                </div>
            )}

            <div className="min-h-screen lg:pl-[264px]">
                <Topbar
                    page={page}
                    onOpenMenu={() => setMenuOpen(true)}
                    onOpenPalette={() => setPaletteOpen(true)}
                    onOpenApprovals={() => navigate('approvals')}
                />

                <main id="main-content" tabIndex={-1} className="outline-none">
                    {renderPage(page)}
                </main>

                <footer className="mx-auto flex w-full max-w-[1480px] flex-col gap-1.5 px-4 pt-2 pb-7 text-[10.5px] text-dim sm:flex-row sm:items-center sm:justify-between sm:px-6 xl:px-8">
                    <span className="font-mono text-[9.5px] tracking-[0.13em] uppercase">
                        IndoEZ AI Workforce ·{' '}
                        <span className="text-mist">
                            Build Smarter. Grow Faster.
                        </span>
                    </span>
                    <span className="font-mono text-[9.5px] tracking-[0.11em] uppercase">
                        UI concept 1.0 · Illustrative data · No live services
                        connected
                    </span>
                </footer>
            </div>

            <AgentDrawer agentId={agentId} onClose={() => setAgentId(null)} />
            <TaskDrawer taskId={taskId} onClose={() => setTaskId(null)} />
            <TaskModal
                open={taskModal.open}
                presetAgentId={taskModal.preset}
                onClose={() => setTaskModal({ open: false, preset: undefined })}
            />
            <DocDrawer docId={docId} onClose={() => setDocId(null)} />
            <NewDocModal
                open={newDocOpen}
                onClose={() => setNewDocOpen(false)}
            />
            <ContentDrawer
                contentId={contentId}
                onClose={() => setContentId(null)}
            />
            <NewContentModal
                open={newContentOpen}
                onClose={() => setNewContentOpen(false)}
            />
            <LeadModal
                open={newLeadOpen}
                onClose={() => setNewLeadOpen(false)}
            />
            <CommandPalette
                open={paletteOpen}
                onClose={() => setPaletteOpen(false)}
            />

            <div
                role="status"
                aria-live="polite"
                className="pointer-events-none fixed inset-x-4 top-[72px] z-[120] flex flex-col gap-2 sm:inset-x-auto sm:top-auto sm:bottom-5 sm:left-5 sm:w-[360px] lg:left-[288px]"
            >
                {toasts.map((item) => {
                    const style = toastStyles[item.tone];
                    const Icon = style.Icon;
                    return (
                        <div
                            key={item.id}
                            className={cn(
                                'animate-rise pointer-events-auto flex items-start gap-3 rounded-2xl border bg-[#081a34]/96 p-3.5 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl',
                                style.border,
                            )}
                        >
                            <Icon
                                size={17}
                                className={cn('mt-0.5 shrink-0', style.icon)}
                            />
                            <p className="min-w-0 flex-1 text-[12.5px] leading-snug font-medium text-[#eaf2ff]">
                                {item.message}
                            </p>
                            <button
                                type="button"
                                aria-label="Dismiss notification"
                                onClick={() =>
                                    setToasts((current) =>
                                        current.filter(
                                            (toastItem) =>
                                                toastItem.id !== item.id,
                                        ),
                                    )
                                }
                                className="-mt-1 -mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-dim transition hover:bg-white/[0.06] hover:text-white"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    );
                })}
            </div>
        </UIContext.Provider>
    );
}

export default function App({ initial }: { initial: WorkforceState }) {
    // Reverb ping: any tab that changed the workspace refreshes every other tab.
    useEffect(() => {
        if (!echo) return;

        let timer: number | undefined;
        const channel = echo
            .channel('workforce')
            .listen('.workforce.updated', () => {
                window.clearTimeout(timer);
                timer = window.setTimeout(() => {
                    router.reload({ only: ['workforce'] });
                }, 250);
            });

        return () => {
            window.clearTimeout(timer);
            echo?.leave('workforce');
            channel.stopListening('.workforce.updated');
        };
    }, []);

    return (
        <WorkforceProvider initial={initial}>
            <Shell />
        </WorkforceProvider>
    );
}

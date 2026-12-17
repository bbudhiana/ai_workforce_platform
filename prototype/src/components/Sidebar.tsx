import { Sparkles, X } from 'lucide-react';
import { cn } from '../cn';
import { deriveMetrics } from '../logic';
import { NAV_ITEMS, NAV_SECTIONS } from '../nav';
import { useWorkforce } from '../store';
import type { PageId } from '../types';
import { BrandMark } from './ui';

export function SidebarContent({
    page,
    onNavigate,
    onClose,
}: {
    page: PageId;
    onNavigate: (page: PageId) => void;
    onClose?: () => void;
}) {
    const { state } = useWorkforce();
    const metrics = deriveMetrics(state);

    return (
        <div className="flex h-full flex-col">
            <div className="flex items-center gap-3 px-5 pt-5 pb-4">
                <BrandMark size={40} />
                <div className="min-w-0">
                    <div className="font-display text-[17px] leading-none font-bold tracking-[0.17em] text-white">
                        INDOEZ
                    </div>
                    <div className="mt-1.5 font-mono text-[8.5px] tracking-[0.155em] text-dim">
                        AI WORKFORCE PLATFORM
                    </div>
                </div>
                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close navigation"
                        className="icon-btn ml-auto !h-8 !w-8"
                    >
                        <X size={16} />
                    </button>
                )}
            </div>

            <div className="mx-4 flex items-center justify-between rounded-xl border border-mint/15 bg-mint/[0.045] px-3 py-2">
                <span className="flex items-center gap-2 font-mono text-[9.5px] font-medium tracking-[0.14em] text-mint uppercase">
                    <span className="live-dot" />
                    AI Core · Online
                </span>
                <span className="tabnum font-mono text-[10px] text-mist">
                    {metrics.activeAgents}/{metrics.totalAgents}
                </span>
            </div>

            <nav
                aria-label="Primary"
                className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-4"
            >
                {NAV_SECTIONS.map((section) => (
                    <div key={section}>
                        <div className="px-3 pt-4 pb-1.5 font-mono text-[9px] font-medium tracking-[0.2em] text-dim/80 uppercase">
                            {section}
                        </div>
                        <div className="space-y-0.5">
                            {NAV_ITEMS.filter(
                                (item) => item.section === section,
                            ).map((item) => {
                                const active = item.id === page;
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        aria-current={
                                            active ? 'page' : undefined
                                        }
                                        onClick={() => {
                                            onNavigate(item.id);
                                            onClose?.();
                                        }}
                                        className={cn(
                                            'group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-colors duration-200',
                                            active
                                                ? 'bg-[linear-gradient(90deg,rgba(47,107,255,0.22),rgba(47,107,255,0.04))] text-white'
                                                : 'text-mist hover:bg-white/[0.045] hover:text-white',
                                        )}
                                    >
                                        {active && (
                                            <span className="absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-cyan shadow-[0_0_12px_rgba(34,211,238,0.9)]" />
                                        )}
                                        <Icon
                                            size={17}
                                            strokeWidth={active ? 2.2 : 1.8}
                                            className={cn(
                                                'shrink-0 transition-colors',
                                                active
                                                    ? 'text-cyan'
                                                    : 'text-dim group-hover:text-electric-soft',
                                            )}
                                        />
                                        <span className="flex-1 truncate">
                                            {item.label}
                                        </span>
                                        {item.id === 'approvals' &&
                                            metrics.pendingApprovals > 0 && (
                                                <span className="min-w-5 rounded-full border border-amber/30 bg-amber/15 px-1.5 py-0.5 text-center font-mono text-[9px] leading-none font-semibold text-amber">
                                                    {metrics.pendingApprovals}
                                                </span>
                                            )}
                                        {item.id === 'employees' && (
                                            <span className="tabnum font-mono text-[9.5px] text-dim">
                                                {metrics.activeAgents}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            <div className="shrink-0 p-4 pt-2">
                <div className="rounded-2xl border border-electric/20 bg-[linear-gradient(155deg,rgba(31,94,242,0.2),rgba(6,19,38,0.55))] p-3.5">
                    <div className="flex items-center justify-between">
                        <span className="eyebrow text-cyan">
                            Prototype mode
                        </span>
                        <Sparkles size={13} className="text-cyan" />
                    </div>
                    <p className="mt-2 font-display text-[15px] leading-snug font-medium tracking-[-0.015em] text-white">
                        Build Smarter.
                        <br />
                        Grow Faster.
                    </p>
                    <p className="mt-2 text-[10.5px] leading-relaxed text-dim">
                        UI concept 1.0 · Illustrative data, no live services
                        connected.
                    </p>
                </div>
                <div className="mt-3 flex items-center gap-3 px-1">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] font-display text-xs font-semibold text-white">
                        F
                    </div>
                    <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-white">
                            Founder
                        </div>
                        <div className="font-mono text-[8.5px] tracking-[0.14em] text-dim uppercase">
                            Workspace owner
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function DesktopSidebar({
    page,
    onNavigate,
}: {
    page: PageId;
    onNavigate: (page: PageId) => void;
}) {
    return (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-white/[0.06] bg-[#050f20]/90 backdrop-blur-xl lg:block">
            <SidebarContent page={page} onNavigate={onNavigate} />
        </aside>
    );
}

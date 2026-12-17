import {
    ArrowRight,
    CalendarDays,
    ChevronRight,
    CircleCheck,
    Clock,
    Eye,
    FilePenLine,
    Plus,
} from 'lucide-react';
import { cn } from '../cn';
import { CONTENT_LABELS } from '../logic';
import { useWorkforce } from '../store';
import type { ContentChannel, ContentItem, ContentStatus } from '../types';
import { useUI } from '../ui-context';
import { PageHeader, Pill, type Tone } from '../components/ui';

const statusTone: Record<ContentStatus, Tone> = {
    draft: 'slate',
    review: 'amber',
    scheduled: 'blue',
    published: 'mint',
};

const channelStyle: Record<ContentChannel, string> = {
    LinkedIn:
        'border-electric/35 bg-electric/14 text-[#d3e2ff] hover:bg-electric/24',
    Instagram: 'border-rose/30 bg-rose/10 text-[#ffd3db] hover:bg-rose/20',
    Email: 'border-cyan/30 bg-cyan/10 text-[#c9f5fc] hover:bg-cyan/20',
    YouTube: 'border-amber/30 bg-amber/10 text-[#ffe2b3] hover:bg-amber/20',
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function statusCount(content: ContentItem[], status: ContentStatus) {
    return content.filter((item) => item.status === status).length;
}

function CalendarCell({
    day,
    items,
    today,
    onOpen,
}: {
    day: number | null;
    items: ContentItem[];
    today: number;
    onOpen: (id: string) => void;
}) {
    if (day === null) {
        return (
            <div
                className="min-h-[112px] border-r border-b border-white/[0.055] bg-white/[0.012]"
                aria-hidden="true"
            />
        );
    }
    const isToday = day === today;
    return (
        <div
            className={cn(
                'min-h-[112px] border-r border-b border-white/[0.055] p-2',
                isToday && 'bg-electric/[0.055]',
            )}
        >
            <div className="flex items-center justify-between">
                <span
                    className={cn(
                        'tabnum flex h-6 w-6 items-center justify-center rounded-full font-mono text-[10px]',
                        isToday
                            ? 'bg-cyan font-bold text-[#041424] shadow-[0_0_14px_-2px_rgba(34,211,238,0.8)]'
                            : 'text-dim',
                    )}
                >
                    {day}
                </span>
                {isToday && (
                    <span className="font-mono text-[8px] tracking-[0.1em] text-cyan uppercase">
                        Today
                    </span>
                )}
            </div>
            <div className="mt-1.5 space-y-1.5">
                {items.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => onOpen(item.id)}
                        title={`${item.title} · ${item.channel} · ${CONTENT_LABELS[item.status]}`}
                        className={cn(
                            'block w-full rounded-lg border px-2 py-1.5 text-left transition-colors',
                            channelStyle[item.channel],
                        )}
                    >
                        <span className="line-clamp-2 text-[10px] leading-[1.3] font-semibold">
                            {item.title}
                        </span>
                        <span className="mt-1 block font-mono text-[8px] tracking-[0.06em] uppercase opacity-70">
                            {item.channel} · {CONTENT_LABELS[item.status]}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    );
}

export function MarketingPage() {
    const { state } = useWorkforce();
    const { openContent, openNewContent } = useUI();
    const { firstWeekday, daysInMonth, day: today } = state.clock;
    const cells: Array<number | null> = Array.from(
        { length: 42 },
        (_, index) => {
            const day = index - firstWeekday + 1;
            return day >= 1 && day <= daysInMonth ? day : null;
        },
    );
    const sorted = [...state.content].sort((a, b) => a.day - b.day);
    const reviewQueue = sorted.filter((item) => item.status === 'review');
    const scheduled = sorted
        .filter((item) => item.status === 'scheduled')
        .slice(0, 4);

    const stats: Array<{
        label: string;
        value: number;
        hint: string;
        icon: typeof Eye;
    }> = [
        {
            label: 'Published',
            value: statusCount(state.content, 'published'),
            hint: 'Live this month',
            icon: CircleCheck,
        },
        {
            label: 'Scheduled',
            value: statusCount(state.content, 'scheduled'),
            hint: 'Queued to go out',
            icon: Clock,
        },
        {
            label: 'In review',
            value: statusCount(state.content, 'review'),
            hint: 'Waiting for approval',
            icon: Eye,
        },
        {
            label: 'Drafts',
            value: statusCount(state.content, 'draft'),
            hint: 'Being shaped by Maya',
            icon: FilePenLine,
        },
    ];

    return (
        <div className="mx-auto w-full max-w-[1480px] space-y-5 px-4 py-6 sm:px-6 sm:py-7 xl:px-8">
            <PageHeader
                eyebrow="Marketing Studio"
                title="Marketing Studio"
                description="Maya’s content engine from idea to publish. Review the month, open any asset to move it through draft, review, scheduled, and published."
            >
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={openNewContent}
                >
                    <Plus size={16} />
                    New content
                </button>
            </PageHeader>

            <section
                aria-label="Content summary"
                className="panel grid grid-cols-2 gap-px overflow-hidden p-0 xl:grid-cols-4"
            >
                {stats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <div
                            key={stat.label}
                            className="bg-[linear-gradient(180deg,rgba(11,29,57,0.94),rgba(6,19,40,0.96))] p-4 sm:p-5"
                        >
                            <div className="flex items-center justify-between">
                                <span className="font-mono text-[9.5px] font-medium tracking-[0.14em] text-dim uppercase">
                                    {stat.label}
                                </span>
                                <Icon size={15} className="text-dim" />
                            </div>
                            <div className="metric-num mt-3 text-[36px] text-white">
                                {stat.value}
                            </div>
                            <div className="mt-2 text-[11px] text-dim">
                                {stat.hint}
                            </div>
                        </div>
                    );
                })}
            </section>

            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_312px]">
                <section
                    aria-labelledby="calendar-title"
                    className="panel overflow-hidden p-0"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-electric/25 bg-electric/12 text-electric-soft">
                                <CalendarDays size={16} />
                            </span>
                            <div>
                                <h2
                                    id="calendar-title"
                                    className="font-display text-lg font-semibold tracking-[-0.025em] text-white"
                                >
                                    {state.clock.monthLabel}
                                </h2>
                                <p className="text-[11px] text-dim">
                                    Content calendar · {state.content.length}{' '}
                                    assets planned
                                </p>
                            </div>
                        </div>
                        <Pill tone="blue">Campaign view</Pill>
                    </div>

                    {/* Desktop calendar */}
                    <div className="hidden overflow-x-auto xl:block">
                        <div className="min-w-[720px]">
                            <div className="grid grid-cols-7 border-b border-white/[0.055] bg-white/[0.018]">
                                {WEEKDAYS.map((weekday) => (
                                    <div
                                        key={weekday}
                                        className="px-2.5 py-2.5 font-mono text-[9px] font-medium tracking-[0.14em] text-dim uppercase"
                                    >
                                        {weekday}
                                    </div>
                                ))}
                            </div>
                            <div className="grid grid-cols-7">
                                {cells.map((day, index) => (
                                    <CalendarCell
                                        key={index}
                                        day={day}
                                        items={
                                            day
                                                ? sorted.filter(
                                                      (item) =>
                                                          item.day === day,
                                                  )
                                                : []
                                        }
                                        today={today}
                                        onOpen={openContent}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Compact agenda for smaller screens */}
                    <ul className="divide-y divide-white/[0.055] xl:hidden">
                        {sorted.map((item) => (
                            <li key={item.id}>
                                <button
                                    type="button"
                                    onClick={() => openContent(item.id)}
                                    className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.025] sm:px-5"
                                >
                                    <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border border-electric/20 bg-electric/[0.07]">
                                        <span className="tabnum font-display text-[16px] leading-none font-semibold text-white">
                                            {item.day}
                                        </span>
                                        <span className="mt-0.5 font-mono text-[7.5px] tracking-[0.12em] text-dim uppercase">
                                            {state.clock.monthLabel.slice(0, 3)}
                                        </span>
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-[13px] font-semibold text-[#e8f1ff]">
                                            {item.title}
                                        </span>
                                        <span className="mt-1 block font-mono text-[9px] tracking-[0.08em] text-dim uppercase">
                                            {item.channel} · {item.format}
                                        </span>
                                    </span>
                                    <Pill tone={statusTone[item.status]}>
                                        {CONTENT_LABELS[item.status]}
                                    </Pill>
                                    <ChevronRight
                                        size={15}
                                        className="hidden shrink-0 text-dim sm:block"
                                    />
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>

                <aside className="space-y-5">
                    <section
                        aria-labelledby="review-queue-title"
                        className="panel p-5"
                    >
                        <div className="flex items-center justify-between">
                            <h2
                                id="review-queue-title"
                                className="font-display text-lg font-semibold tracking-[-0.025em] text-white"
                            >
                                Review queue
                            </h2>
                            <Pill
                                tone={reviewQueue.length > 0 ? 'amber' : 'mint'}
                                dot
                            >
                                {reviewQueue.length} waiting
                            </Pill>
                        </div>
                        <p className="mt-1 text-[11.5px] text-dim">
                            Maya’s drafts that need a Founder decision.
                        </p>

                        {reviewQueue.length === 0 ? (
                            <div className="mt-4 rounded-xl border border-dashed border-white/[0.09] px-4 py-5 text-center text-[12px] leading-relaxed text-dim">
                                Nothing is waiting for review. Open a draft in
                                the calendar to move it forward.
                            </div>
                        ) : (
                            <ul className="mt-4 space-y-2">
                                {reviewQueue.map((item) => (
                                    <li key={item.id}>
                                        <button
                                            type="button"
                                            onClick={() => openContent(item.id)}
                                            className="panel-soft group flex w-full items-start gap-3 p-3 text-left transition hover:border-electric/35"
                                        >
                                            <span className="mt-0.5 flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-lg border border-white/10 bg-white/[0.04]">
                                                <span className="tabnum font-display text-[13px] leading-none font-semibold text-white">
                                                    {item.day}
                                                </span>
                                                <span className="font-mono text-[7px] text-dim uppercase">
                                                    Jan
                                                </span>
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-[12px] leading-snug font-semibold text-[#e8f1ff] group-hover:text-white">
                                                    {item.title}
                                                </span>
                                                <span className="mt-1 block font-mono text-[9px] tracking-[0.08em] text-dim uppercase">
                                                    {item.channel} ·{' '}
                                                    {item.format}
                                                </span>
                                            </span>
                                            <ArrowRight
                                                size={14}
                                                className="mt-1 shrink-0 text-dim transition-transform group-hover:translate-x-0.5 group-hover:text-electric-soft"
                                            />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section
                        aria-labelledby="scheduled-title"
                        className="panel p-5"
                    >
                        <div className="flex items-center justify-between">
                            <h2
                                id="scheduled-title"
                                className="font-display text-lg font-semibold tracking-[-0.025em] text-white"
                            >
                                Scheduled next
                            </h2>
                            <Pill tone="blue">
                                {statusCount(state.content, 'scheduled')} queued
                            </Pill>
                        </div>
                        {scheduled.length === 0 ? (
                            <p className="mt-3 text-[12px] leading-relaxed text-dim">
                                No scheduled assets yet.
                            </p>
                        ) : (
                            <ol className="mt-4 space-y-3">
                                {scheduled.map((item) => (
                                    <li key={item.id}>
                                        <button
                                            type="button"
                                            onClick={() => openContent(item.id)}
                                            className="flex w-full items-center gap-3 text-left"
                                        >
                                            <span className="tabnum w-12 shrink-0 font-mono text-[10px] text-cyan">
                                                Jan {item.day}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-[12px] font-medium text-[#dbe8fb]">
                                                    {item.title}
                                                </span>
                                                <span className="block font-mono text-[9px] tracking-[0.08em] text-dim uppercase">
                                                    {item.channel}
                                                </span>
                                            </span>
                                            <ChevronRight
                                                size={14}
                                                className="shrink-0 text-dim"
                                            />
                                        </button>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
                </aside>
            </div>
        </div>
    );
}

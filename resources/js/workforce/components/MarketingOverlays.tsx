import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, Check, Plus } from 'lucide-react';
import { cn } from '../cn';
import {
    CONTENT_FLOW,
    CONTENT_LABELS,
    nextContentStatus,
    prevContentStatus,
} from '../logic';
import { useWorkforce } from '../store';
import type { ContentChannel, ContentStatus } from '../types';
import { useUI } from '../ui-context';
import { AgentAvatar, Drawer, Modal, Pill, type Tone } from './ui';

const statusTone: Record<ContentStatus, Tone> = {
    draft: 'slate',
    review: 'amber',
    scheduled: 'blue',
    published: 'mint',
};

const channels: ContentChannel[] = [
    'LinkedIn',
    'Instagram',
    'Email',
    'YouTube',
];

const nextActionLabel: Record<ContentStatus, string> = {
    draft: 'Submit for review',
    review: 'Approve & schedule',
    scheduled: 'Publish now',
    published: 'Close',
};

const statusHint: Record<ContentStatus, string> = {
    draft: 'This asset is still being shaped. Submit it when the draft is ready for Founder review.',
    review: 'Waiting for your decision. Approving moves it to Scheduled; you can still return it to draft.',
    scheduled:
        'Approved and queued. Publish now when the asset goes live on the channel.',
    published:
        'Live on the channel. Unscheduling returns it to review if something needs to change.',
};

export function ContentDrawer({
    contentId,
    onClose,
}: {
    contentId: string | null;
    onClose: () => void;
}) {
    const { state, dispatch } = useWorkforce();
    const { toast } = useUI();
    const item = contentId
        ? state.content.find((entry) => entry.id === contentId)
        : undefined;
    if (!item) return null;

    const owner = state.agents.find((agent) => agent.id === item.ownerId);
    const next = nextContentStatus(item.status);
    const prev = prevContentStatus(item.status);
    const currentIndex = CONTENT_FLOW.indexOf(item.status);

    function move(status: ContentStatus) {
        if (!item) return;
        dispatch({ type: 'SET_CONTENT_STATUS', id: item.id, status });
        const messages: Record<ContentStatus, string> = {
            draft: `“${item.title}” returned to draft.`,
            review: `“${item.title}” submitted for Founder review.`,
            scheduled: `“${item.title}” approved and scheduled for ${state.clock.monthLabel.slice(0, 3)} ${item.day} on ${item.channel}.`,
            published: `“${item.title}” is now live on ${item.channel}.`,
        };
        toast(
            messages[status],
            status === 'published'
                ? 'success'
                : status === 'draft'
                  ? 'warning'
                  : 'info',
        );
    }

    return (
        <Drawer
            open
            eyebrow={`Marketing Studio · ${item.campaign}`}
            onClose={onClose}
            width="sm:max-w-[560px]"
            footer={
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                    {prev ? (
                        <button
                            type="button"
                            className="btn btn-quiet btn-sm"
                            onClick={() => move(prev)}
                        >
                            <ArrowLeft size={14} />
                            Back to {CONTENT_LABELS[prev]}
                        </button>
                    ) : (
                        <span className="hidden font-mono text-[9.5px] tracking-[0.12em] text-dim uppercase sm:inline">
                            Step {currentIndex + 1} of 4
                        </span>
                    )}
                    {next ? (
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => move(next)}
                        >
                            {nextActionLabel[item.status]}
                            <ArrowRight size={15} />
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={onClose}
                        >
                            Close asset
                        </button>
                    )}
                </div>
            }
        >
            <div className="border-b border-white/[0.07] p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                    <Pill tone="blue">{item.channel}</Pill>
                    <Pill tone={statusTone[item.status]} dot>
                        {CONTENT_LABELS[item.status]}
                    </Pill>
                    <span className="tabnum ml-auto inline-flex items-center gap-1.5 font-mono text-[10px] text-mist">
                        <CalendarDays size={12} className="text-cyan" />
                        {state.clock.monthLabel.slice(0, 3)} {item.day},{' '}
                        {state.clock.year}
                    </span>
                </div>
                <h2 className="mt-4 font-display text-[25px] leading-[1.16] font-semibold tracking-[-0.032em] text-white">
                    {item.title}
                </h2>
                <p className="mt-3 text-[13.5px] leading-relaxed text-mist">
                    {item.excerpt}
                </p>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
                <section
                    aria-label="Publishing workflow"
                    className="panel-soft p-4"
                >
                    <div className="flex items-center justify-between gap-2">
                        {CONTENT_FLOW.map((status, index) => {
                            const done = index < currentIndex;
                            const current = index === currentIndex;
                            return (
                                <div
                                    key={status}
                                    className="flex min-w-0 flex-1 items-center gap-2 last:flex-none"
                                >
                                    <div className="flex min-w-0 flex-col items-center gap-1.5">
                                        <span
                                            className={cn(
                                                'flex h-6 w-6 items-center justify-center rounded-full border font-mono text-[9px] font-semibold transition-colors',
                                                current
                                                    ? 'border-cyan/60 bg-cyan text-[#041424] shadow-[0_0_16px_-4px_rgba(34,211,238,0.9)]'
                                                    : done
                                                      ? 'border-mint/45 bg-mint/15 text-mint'
                                                      : 'border-white/10 bg-white/[0.035] text-dim',
                                            )}
                                        >
                                            {done ? (
                                                <Check size={11} />
                                            ) : (
                                                index + 1
                                            )}
                                        </span>
                                        <span
                                            className={cn(
                                                'font-mono text-[8px] tracking-[0.06em] whitespace-nowrap uppercase sm:text-[8.5px]',
                                                current
                                                    ? 'text-white'
                                                    : done
                                                      ? 'text-mist'
                                                      : 'text-dim',
                                            )}
                                        >
                                            {CONTENT_LABELS[status]}
                                        </span>
                                    </div>
                                    {index < CONTENT_FLOW.length - 1 && (
                                        <span
                                            className={cn(
                                                'mb-4 h-px min-w-2 flex-1',
                                                index < currentIndex
                                                    ? 'bg-mint/45'
                                                    : 'bg-white/10',
                                            )}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                    <p className="mt-3 border-t border-white/[0.06] pt-3 text-[11.5px] leading-relaxed text-dim">
                        {statusHint[item.status]}
                    </p>
                </section>

                <dl className="grid grid-cols-2 gap-2.5">
                    <div className="panel-soft px-3.5 py-3">
                        <dt className="font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                            Owner
                        </dt>
                        <dd className="mt-2 flex items-center gap-2">
                            {owner && (
                                <AgentAvatar
                                    agent={owner}
                                    size="xs"
                                    showStatus
                                />
                            )}
                            <span className="text-[12.5px] font-semibold text-white">
                                {owner?.name}
                            </span>
                        </dd>
                    </div>
                    <div className="panel-soft px-3.5 py-3">
                        <dt className="font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                            Format
                        </dt>
                        <dd className="mt-2 text-[12.5px] leading-snug font-semibold text-white">
                            {item.format}
                        </dd>
                    </div>
                    <div className="panel-soft px-3.5 py-3">
                        <dt className="font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                            Campaign
                        </dt>
                        <dd className="mt-2 text-[12.5px] leading-snug font-semibold text-white">
                            {item.campaign}
                        </dd>
                    </div>
                    <div className="panel-soft px-3.5 py-3">
                        <dt className="font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                            Channel
                        </dt>
                        <dd className="mt-2 text-[12.5px] leading-snug font-semibold text-white">
                            {item.channel}
                        </dd>
                    </div>
                </dl>

                <div className="rounded-2xl border border-electric/20 bg-electric/[0.055] px-4 py-3.5 text-[12px] leading-relaxed text-mist">
                    <span className="font-semibold text-white">
                        Founder control:
                    </span>{' '}
                    scheduling and publishing are separate steps. Nothing goes
                    live until you press “Publish now”.
                </div>
            </div>
        </Drawer>
    );
}

export function NewContentModal({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const { state, dispatch } = useWorkforce();
    const { toast } = useUI();
    const [title, setTitle] = useState('');
    const [channel, setChannel] = useState<ContentChannel>('LinkedIn');
    const [day, setDay] = useState('12');
    const [format, setFormat] = useState('');
    const [campaign, setCampaign] = useState('AI Workforce Launch');
    const [excerpt, setExcerpt] = useState('');
    const month = state.clock.monthLabel;

    useEffect(() => {
        if (!open) return;
        setTitle('');
        setChannel('LinkedIn');
        setDay('12');
        setFormat('');
        setCampaign('AI Workforce Launch');
        setExcerpt('');
    }, [open]);

    function submit(event?: FormEvent) {
        event?.preventDefault();
        const cleanTitle = title.trim();
        if (!cleanTitle) {
            toast('Give the content a working title first.', 'warning');
            return;
        }
        const dayNumber = Number(day);
        if (
            !Number.isInteger(dayNumber) ||
            dayNumber < 1 ||
            dayNumber > state.clock.daysInMonth
        ) {
            toast(
                `Pick a publish day between 1 and ${state.clock.daysInMonth} in ${month}.`,
                'warning',
            );
            return;
        }
        dispatch({
            type: 'ADD_CONTENT',
            input: {
                title: cleanTitle,
                channel,
                day: dayNumber,
                format: format.trim() || 'Post',
                campaign: campaign.trim() || 'Always-on',
                excerpt: excerpt.trim() || 'Draft brief pending from Maya.',
            },
        });
        toast(
            `Content brief added to ${month.slice(0, 3)} ${dayNumber} as a draft.`,
            'success',
        );
        onClose();
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="New content brief"
            description={`Plant a new asset on the ${month} calendar. It starts as a draft owned by Maya and can be moved through review, scheduled, and published.`}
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
                        <Plus size={15} />
                        Add to calendar
                    </button>
                </>
            }
        >
            <div>
                <label htmlFor="content-title" className="field-label">
                    Working title
                </label>
                <input
                    id="content-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="e.g. Carousel: 3 signs your team needs an AI Employee"
                    className="input"
                    autoFocus
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                <div>
                    <label htmlFor="content-channel" className="field-label">
                        Channel
                    </label>
                    <select
                        id="content-channel"
                        value={channel}
                        onChange={(event) =>
                            setChannel(event.target.value as ContentChannel)
                        }
                        className="input"
                    >
                        {channels.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="content-day" className="field-label">
                        Publish day · Jan
                    </label>
                    <select
                        id="content-day"
                        value={day}
                        onChange={(event) => setDay(event.target.value)}
                        className="input"
                    >
                        {Array.from(
                            { length: 31 },
                            (_, index) => index + 1,
                        ).map((value) => (
                            <option key={value} value={value}>
                                {value}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="content-format" className="field-label">
                        Format
                    </label>
                    <input
                        id="content-format"
                        value={format}
                        onChange={(event) => setFormat(event.target.value)}
                        placeholder="Carousel · 5 slides"
                        className="input"
                    />
                </div>
            </div>

            <div>
                <label htmlFor="content-campaign" className="field-label">
                    Campaign
                </label>
                <input
                    id="content-campaign"
                    value={campaign}
                    onChange={(event) => setCampaign(event.target.value)}
                    placeholder="AI Workforce Launch"
                    className="input"
                />
            </div>

            <div>
                <label htmlFor="content-excerpt" className="field-label">
                    Creative brief{' '}
                    <span className="tracking-normal text-dim/70 normal-case">
                        (optional)
                    </span>
                </label>
                <textarea
                    id="content-excerpt"
                    rows={3}
                    value={excerpt}
                    onChange={(event) => setExcerpt(event.target.value)}
                    placeholder="What is the hook, who is it for, and what should the reader do next?"
                    className="input resize-none"
                />
            </div>
        </Modal>
    );
}

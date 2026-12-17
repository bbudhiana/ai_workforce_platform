import {
    useEffect,
    useId,
    useRef,
    type ReactNode,
    type RefObject,
} from 'react';
import { X } from 'lucide-react';
import { cn } from '../cn';
import { useBodyLock, useEscape } from '../hooks';
import type { Agent } from '../types';

export function BrandMark({ size = 38 }: { size?: number }) {
    return (
        <span
            aria-hidden="true"
            className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[30%] border border-white/25 bg-[linear-gradient(140deg,#4484ff_0%,#1f5ef2_48%,#18b7e8_100%)] shadow-[0_10px_28px_-10px_rgba(47,107,255,0.9),inset_0_1px_0_rgba(255,255,255,0.35)]"
            style={{ width: size, height: size, fontSize: size * 0.41 }}
        >
            <span className="absolute inset-0 bg-[linear-gradient(120deg,transparent_35%,rgba(255,255,255,0.22)_50%,transparent_65%)]" />
            <span className="relative font-display leading-none font-bold tracking-[-0.09em] text-white italic">
                EZ
            </span>
        </span>
    );
}

const avatarSizes = { xs: 24, sm: 32, md: 40, lg: 56, xl: 76 } as const;

export function AgentAvatar({
    agent,
    size = 'md',
    showStatus = false,
    className,
}: {
    agent: Agent;
    size?: keyof typeof avatarSizes;
    showStatus?: boolean;
    className?: string;
}) {
    const px = avatarSizes[size];
    return (
        <span className={cn('relative inline-flex shrink-0', className)}>
            <span
                aria-hidden="true"
                className="inline-flex items-center justify-center rounded-full border font-display font-semibold tracking-[-0.02em]"
                style={{
                    width: px,
                    height: px,
                    fontSize: Math.max(9, px * 0.32),
                    color: agent.accent,
                    borderColor: `${agent.accent}66`,
                    background: `linear-gradient(145deg, ${agent.accent}2e, rgba(7,21,43,0.9) 70%)`,
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.08), 0 0 0 3px ${agent.accent}0d`,
                    opacity: agent.status === 'paused' ? 0.6 : 1,
                }}
            >
                {agent.initials}
            </span>
            {showStatus && (
                <span
                    className={cn(
                        'absolute -right-0.5 -bottom-0.5 rounded-full border-2 border-[#07152b]',
                        px <= 24
                            ? 'h-2 w-2'
                            : px <= 40
                              ? 'h-2.5 w-2.5'
                              : 'h-3.5 w-3.5',
                        agent.status === 'active' ? 'bg-mint' : 'bg-dim',
                    )}
                />
            )}
        </span>
    );
}

export type Tone =
    | 'slate'
    | 'blue'
    | 'cyan'
    | 'mint'
    | 'amber'
    | 'rose'
    | 'violet';

const toneClasses: Record<Tone, string> = {
    slate: 'border-white/10 bg-white/[0.055] text-mist',
    blue: 'border-electric/35 bg-electric/15 text-[#a9c3ff]',
    cyan: 'border-cyan/30 bg-cyan/10 text-cyan',
    mint: 'border-mint/30 bg-mint/10 text-mint',
    amber: 'border-amber/30 bg-amber/10 text-amber',
    rose: 'border-rose/30 bg-rose/10 text-rose',
    violet: 'border-violet/30 bg-violet/10 text-violet',
};

export function Pill({
    tone = 'slate',
    dot = false,
    children,
    className,
}: {
    tone?: Tone;
    dot?: boolean;
    children: ReactNode;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.07em] whitespace-nowrap uppercase',
                toneClasses[tone],
                className,
            )}
        >
            {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            {children}
        </span>
    );
}

export function ProgressBar({
    value,
    tone = 'blue',
    className,
}: {
    value: number;
    tone?: 'blue' | 'cyan' | 'mint' | 'amber' | 'rose' | 'violet';
    className?: string;
}) {
    const fills: Record<string, string> = {
        blue: 'linear-gradient(90deg,#2f6bff,#77a2ff)',
        cyan: 'linear-gradient(90deg,#0ea5c9,#22d3ee)',
        mint: 'linear-gradient(90deg,#1aa876,#3ddc97)',
        amber: 'linear-gradient(90deg,#d9912e,#f6b855)',
        rose: 'linear-gradient(90deg,#d94d66,#ff7088)',
        violet: 'linear-gradient(90deg,#6e5cf0,#a99cff)',
    };
    const width = Math.max(0, Math.min(100, value));
    return (
        <div
            className={cn(
                'h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]',
                className,
            )}
        >
            <div
                className="h-full rounded-full transition-[width] duration-500 ease-out"
                style={{ width: `${width}%`, background: fills[tone] }}
            />
        </div>
    );
}

export function Switch({
    checked,
    onChange,
    label,
}: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={() => onChange(!checked)}
            className={cn(
                'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200',
                checked
                    ? 'border-electric/70 bg-electric shadow-[0_0_18px_-4px_rgba(47,107,255,0.9)]'
                    : 'border-white/15 bg-white/[0.06]',
            )}
        >
            <span
                className={cn(
                    'inline-block h-4 w-4 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.45)] transition-transform duration-200',
                    checked ? 'translate-x-[23px]' : 'translate-x-[3px]',
                )}
            />
        </button>
    );
}

export function PageHeader({
    eyebrow,
    title,
    description,
    children,
}: {
    eyebrow: string;
    title: string;
    description: string;
    children?: ReactNode;
}) {
    return (
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
                <p className="eyebrow flex items-center gap-2">
                    <span className="h-px w-6 bg-cyan/70" />
                    {eyebrow}
                </p>
                <h1 className="mt-3 font-display text-[clamp(1.9rem,3.2vw,2.75rem)] leading-[1.05] font-semibold tracking-[-0.04em] text-white">
                    {title}
                </h1>
                <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-mist">
                    {description}
                </p>
            </div>
            {children && (
                <div className="flex flex-wrap items-center gap-2.5">
                    {children}
                </div>
            )}
        </header>
    );
}

export function EmptyState({
    icon,
    title,
    body,
    action,
}: {
    icon: ReactNode;
    title: string;
    body: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-electric/25 bg-electric/10 text-electric-soft">
                {icon}
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold tracking-[-0.02em] text-white">
                {title}
            </h3>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-mist">
                {body}
            </p>
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

function useDialogBehavior(
    open: boolean,
    onClose: () => void,
    panelRef: RefObject<HTMLElement | null>,
) {
    useEscape(open, onClose);
    useBodyLock(open);

    useEffect(() => {
        if (!open) return;
        const previous = document.activeElement as HTMLElement | null;
        const timer = window.setTimeout(() => panelRef.current?.focus(), 30);
        return () => {
            window.clearTimeout(timer);
            previous?.focus?.();
        };
    }, [open, panelRef]);
}

export function Modal({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    size = 'md',
    onSubmit,
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
    size?: 'md' | 'lg';
    onSubmit?: () => void;
}) {
    const titleId = useId();
    const panelRef = useRef<HTMLDivElement>(null);
    useDialogBehavior(open, onClose, panelRef);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto sm:items-center sm:p-6">
            <button
                type="button"
                tabIndex={-1}
                aria-label="Close dialog"
                className="animate-fade fixed inset-0 cursor-default bg-[#020712]/82 backdrop-blur-md"
                onClick={onClose}
            />
            <div
                ref={panelRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className={cn(
                    'panel animate-modal relative z-10 my-auto max-h-[92vh] w-full overflow-y-auto rounded-b-none p-5 outline-none sm:rounded-[22px] sm:p-6',
                    size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg',
                )}
            >
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2
                            id={titleId}
                            className="font-display text-xl font-semibold tracking-[-0.025em] text-white"
                        >
                            {title}
                        </h2>
                        {description && (
                            <p className="mt-1.5 text-[13px] leading-relaxed text-mist">
                                {description}
                            </p>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="icon-btn !h-8 !w-8 shrink-0"
                    >
                        <X size={16} />
                    </button>
                </div>
                <form
                    className="mt-5"
                    onSubmit={(event) => {
                        event.preventDefault();
                        onSubmit?.();
                    }}
                >
                    <div className="space-y-4">{children}</div>
                    {footer && (
                        <div className="mt-6 flex flex-col-reverse gap-2 border-t border-white/[0.07] pt-5 sm:flex-row sm:justify-end">
                            {footer}
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
}

export function Drawer({
    open,
    onClose,
    eyebrow,
    children,
    footer,
    width = 'sm:max-w-[520px]',
}: {
    open: boolean;
    onClose: () => void;
    eyebrow: string;
    children: ReactNode;
    footer?: ReactNode;
    width?: string;
}) {
    const panelRef = useRef<HTMLElement>(null);
    useDialogBehavior(open, onClose, panelRef);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[70] flex justify-end">
            <button
                type="button"
                tabIndex={-1}
                aria-label="Close panel"
                className="animate-fade absolute inset-0 cursor-default bg-[#020712]/74 backdrop-blur-sm"
                onClick={onClose}
            />
            <aside
                ref={panelRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={eyebrow}
                className={cn(
                    'animate-drawer relative flex h-full w-full flex-col border-l border-line bg-[#061326] shadow-[-32px_0_90px_-30px_rgba(0,0,0,0.9)] outline-none',
                    width,
                )}
            >
                <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.07] px-5">
                    <span className="eyebrow">{eyebrow}</span>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close panel"
                        className="icon-btn !h-8 !w-8"
                    >
                        <X size={16} />
                    </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
                {footer && (
                    <div className="shrink-0 border-t border-white/[0.07] bg-[#061326]/95 p-4 sm:px-5">
                        {footer}
                    </div>
                )}
            </aside>
        </div>
    );
}

import { router } from '@inertiajs/react';
import { Bell, LogOut, Menu, Search } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { navItem } from '../nav';
import { useWorkforce } from '../store';
import type { PageId } from '../types';
import { BrandMark } from './ui';

export function Topbar({
    page,
    onOpenMenu,
    onOpenPalette,
    onOpenApprovals,
}: {
    page: PageId;
    onOpenMenu: () => void;
    onOpenPalette: () => void;
    onOpenApprovals: () => void;
}) {
    const { state } = useWorkforce();
    const pending = state.approvals.filter(
        (approval) => approval.status === 'pending',
    ).length;
    const current = navItem(page);

    return (
        <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#040a17]/78 backdrop-blur-xl">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6 xl:px-8">
                <button
                    type="button"
                    onClick={onOpenMenu}
                    aria-label="Open navigation"
                    className="icon-btn lg:hidden"
                >
                    <Menu size={18} />
                </button>

                <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
                    <BrandMark size={28} />
                    <span className="truncate font-display text-sm font-semibold tracking-[-0.01em] text-white">
                        {current.label}
                    </span>
                </div>

                <div className="hidden min-w-0 items-center gap-2 text-[12px] lg:flex">
                    <span className="font-mono text-[10px] tracking-[0.16em] text-dim uppercase">
                        AI Operations Center
                    </span>
                    <span className="text-dim/50">/</span>
                    <span className="truncate font-medium text-white">
                        {current.label}
                    </span>
                </div>

                <div className="ml-auto flex items-center gap-2.5">
                    <span className="mr-2 hidden font-mono text-[10px] tracking-[0.16em] text-dim uppercase xl:inline">
                        {state.clock.label}
                    </span>

                    <button
                        type="button"
                        onClick={onOpenPalette}
                        className="hidden h-9 w-56 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] px-3 text-left text-[12px] text-dim transition hover:border-electric/40 hover:bg-white/[0.055] hover:text-mist md:flex 2xl:w-64"
                    >
                        <Search size={14} className="shrink-0" />
                        <span className="flex-1 truncate">
                            Search or jump to…
                        </span>
                        <kbd className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-mono text-[9px] text-mist">
                            ⌘K
                        </kbd>
                    </button>
                    <button
                        type="button"
                        onClick={onOpenPalette}
                        aria-label="Search or jump to"
                        className="icon-btn md:hidden"
                    >
                        <Search size={17} />
                    </button>

                    <button
                        type="button"
                        onClick={onOpenApprovals}
                        aria-label={`Open approvals, ${pending} pending`}
                        className="icon-btn relative"
                    >
                        <Bell size={17} />
                        {pending > 0 && (
                            <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full border border-[#050d1c] bg-amber px-1 font-mono text-[9px] leading-none font-bold text-[#1d1403]">
                                {pending}
                            </span>
                        )}
                    </button>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                aria-label="Open account menu"
                                data-test="account-menu-button"
                                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-electric/35 bg-[linear-gradient(145deg,rgba(47,107,255,0.35),rgba(34,211,238,0.14))] font-display text-xs font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-cyan/60"
                            >
                                F
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            align="end"
                            className="w-44 rounded-xl border-white/10 bg-[#071225] text-white shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9)]"
                        >
                            <DropdownMenuLabel className="font-mono text-[9.5px] tracking-[0.12em] text-dim uppercase">
                                Founder
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator className="bg-white/10" />
                            <DropdownMenuItem
                                asChild
                                className="cursor-pointer focus:bg-white/[0.08] focus:text-white"
                            >
                                <button
                                    type="button"
                                    data-test="logout-button"
                                    onClick={() => router.post('/logout')}
                                    className="flex w-full items-center gap-2 text-left text-[12px]"
                                >
                                    <LogOut size={14} />
                                    Log out
                                </button>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </header>
    );
}

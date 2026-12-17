import { useMemo, useState } from 'react';
import { BookOpen, Bookmark, Clock, Plus, Search } from 'lucide-react';
import { cn } from '../cn';
import { useWorkforce } from '../store';
import type { Doc } from '../types';
import { useUI } from '../ui-context';
import {
    AgentAvatar,
    EmptyState,
    PageHeader,
    Pill,
    type Tone,
} from '../components/ui';

const categoryTone: Record<string, Tone> = {
    Brand: 'rose',
    Playbook: 'blue',
    Business: 'amber',
    Research: 'violet',
    Technical: 'cyan',
    Client: 'mint',
};

function DocCard({ doc }: { doc: Doc }) {
    const { state, dispatch } = useWorkforce();
    const { openDoc, toast } = useUI();
    const author = state.agents.find((agent) => agent.id === doc.authorId);
    const tone = categoryTone[doc.category] ?? 'slate';

    function toggleBookmark() {
        dispatch({ type: 'TOGGLE_BOOKMARK', id: doc.id });
        toast(
            doc.bookmarked
                ? `“${doc.title}” removed from saved.`
                : `“${doc.title}” saved to your bookmarks.`,
            'info',
        );
    }

    return (
        <article className="panel card-hover flex h-full flex-col p-5">
            <div className="flex items-center justify-between gap-3">
                <Pill tone={tone}>{doc.category}</Pill>
                <button
                    type="button"
                    onClick={toggleBookmark}
                    aria-label={
                        doc.bookmarked
                            ? `Remove bookmark from ${doc.title}`
                            : `Bookmark ${doc.title}`
                    }
                    aria-pressed={doc.bookmarked}
                    className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-lg border transition-colors',
                        doc.bookmarked
                            ? 'border-cyan/35 bg-cyan/10 text-cyan'
                            : 'border-white/10 bg-white/[0.03] text-dim hover:border-cyan/30 hover:text-cyan',
                    )}
                >
                    <Bookmark
                        size={15}
                        fill={doc.bookmarked ? 'currentColor' : 'none'}
                    />
                </button>
            </div>

            <button
                type="button"
                onClick={() => openDoc(doc.id)}
                className="group mt-4 flex-1 text-left"
            >
                <h2 className="font-display text-[19px] leading-[1.25] font-semibold tracking-[-0.025em] text-white transition-colors group-hover:text-electric-soft">
                    {doc.title}
                </h2>
                <p className="mt-2.5 line-clamp-3 text-[12.5px] leading-relaxed text-mist">
                    {doc.excerpt}
                </p>
            </button>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                <div className="flex min-w-0 items-center gap-2">
                    {author && <AgentAvatar agent={author} size="xs" />}
                    <div className="min-w-0">
                        <div className="truncate text-[11.5px] font-medium text-[#dbe8fb]">
                            {author?.name}
                        </div>
                        <div className="font-mono text-[9px] tracking-[0.08em] text-dim uppercase">
                            Updated {doc.updated}
                        </div>
                    </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-dim">
                    <Clock size={11} />
                    {doc.readMinutes} min
                </span>
            </div>
        </article>
    );
}

export function KnowledgePage() {
    const { state } = useWorkforce();
    const { openNewDoc } = useUI();
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('All');

    const categories = useMemo(
        () => Array.from(new Set(state.docs.map((doc) => doc.category))),
        [state.docs],
    );
    const savedCount = state.docs.filter((doc) => doc.bookmarked).length;
    const filters = ['All', ...categories, 'Saved'];

    const query = search.trim().toLowerCase();
    const docs = state.docs.filter((doc) => {
        const matchesCategory =
            category === 'All'
                ? true
                : category === 'Saved'
                  ? doc.bookmarked
                  : doc.category === category;
        const matchesQuery =
            !query ||
            doc.title.toLowerCase().includes(query) ||
            doc.excerpt.toLowerCase().includes(query) ||
            doc.category.toLowerCase().includes(query) ||
            doc.sections.some((section) =>
                section.body.toLowerCase().includes(query),
            );
        return matchesCategory && matchesQuery;
    });

    function countFor(filter: string) {
        if (filter === 'All') return state.docs.length;
        if (filter === 'Saved') return savedCount;
        return state.docs.filter((doc) => doc.category === filter).length;
    }

    function clear() {
        setSearch('');
        setCategory('All');
    }

    return (
        <div className="mx-auto w-full max-w-[1480px] space-y-5 px-4 py-6 sm:px-6 sm:py-7 xl:px-8">
            <PageHeader
                eyebrow="Knowledge Hub"
                title="What the team knows."
                description="Playbooks, brand rules, research notes, and client context in one shared memory. Everything an agent writes from starts here."
            >
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={openNewDoc}
                >
                    <Plus size={16} />
                    New document
                </button>
            </PageHeader>

            <section
                aria-label="Knowledge filters"
                className="panel flex flex-col gap-3 p-4 xl:flex-row xl:items-center"
            >
                <div className="relative min-w-0 flex-1 xl:max-w-sm">
                    <Search
                        size={15}
                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-dim"
                    />
                    <label htmlFor="doc-search" className="sr-only">
                        Search knowledge
                    </label>
                    <input
                        id="doc-search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search documents, playbooks, research…"
                        className="input !pl-9"
                    />
                </div>
                <div
                    className="flex flex-wrap gap-1.5"
                    role="group"
                    aria-label="Filter by category"
                >
                    {filters.map((filter) => {
                        const active = category === filter;
                        return (
                            <button
                                key={filter}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setCategory(filter)}
                                className={cn(
                                    'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[12px] font-medium transition-colors',
                                    active
                                        ? 'border-electric/55 bg-electric/20 text-white'
                                        : 'border-white/[0.08] bg-white/[0.025] text-mist hover:border-white/15 hover:text-white',
                                )}
                            >
                                {filter === 'Saved' && <Bookmark size={12} />}
                                {filter}
                                <span
                                    className={cn(
                                        'tabnum font-mono text-[10px]',
                                        active
                                            ? 'text-electric-soft'
                                            : 'text-dim',
                                    )}
                                >
                                    {countFor(filter)}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {docs.length === 0 ? (
                <section className="panel">
                    <EmptyState
                        icon={<BookOpen size={21} />}
                        title="No documents found"
                        body="Try a broader search or switch back to all categories. New documents added by you or Dian will appear here instantly."
                        action={
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={clear}
                            >
                                Clear filters
                            </button>
                        }
                    />
                </section>
            ) : (
                <>
                    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                        {docs.map((doc) => (
                            <DocCard key={doc.id} doc={doc} />
                        ))}
                    </div>
                    <p className="px-1 font-mono text-[9.5px] tracking-[0.12em] text-dim uppercase">
                        Showing {docs.length} of {state.docs.length} documents ·{' '}
                        {savedCount} saved
                    </p>
                </>
            )}
        </div>
    );
}

import { useEffect, useState, type FormEvent } from 'react';
import { Bookmark, Check, Clock, FilePlus2 } from 'lucide-react';
import { cn } from '../cn';
import { useWorkforce } from '../store';
import type { DocSection } from '../types';
import { useUI } from '../ui-context';
import { AgentAvatar, Drawer, Modal, Pill, type Tone } from './ui';

const categoryTone: Record<string, Tone> = {
    Brand: 'rose',
    Playbook: 'blue',
    Business: 'amber',
    Research: 'violet',
    Technical: 'cyan',
    Client: 'mint',
};

const categories = [
    'Playbook',
    'Brand',
    'Business',
    'Research',
    'Technical',
    'Client',
];

export function parseSections(markdown: string): DocSection[] {
    const sections: DocSection[] = [];
    let heading = 'Overview';
    let lines: string[] = [];

    const push = () => {
        const body = lines.join('\n').trim();
        if (body) sections.push({ heading, body });
    };

    for (const line of markdown.split('\n')) {
        const match = line.match(/^##\s+(.+)/);
        if (match) {
            push();
            heading = match[1].trim() || 'Overview';
            lines = [];
        } else {
            lines.push(line);
        }
    }
    push();
    return sections.length > 0
        ? sections
        : [{ heading: 'Overview', body: markdown.trim() }];
}

export function DocDrawer({
    docId,
    onClose,
}: {
    docId: string | null;
    onClose: () => void;
}) {
    const { state, dispatch } = useWorkforce();
    const { toast } = useUI();
    const doc = docId
        ? state.docs.find((item) => item.id === docId)
        : undefined;
    if (!doc) return null;

    const author = state.agents.find((agent) => agent.id === doc.authorId);
    const tone = categoryTone[doc.category] ?? 'slate';

    function toggleBookmark() {
        if (!doc) return;
        dispatch({ type: 'TOGGLE_BOOKMARK', id: doc.id });
        toast(
            doc.bookmarked
                ? `“${doc.title}” removed from saved.`
                : `“${doc.title}” saved to your bookmarks.`,
            'info',
        );
    }

    return (
        <Drawer
            open
            eyebrow={`Knowledge Hub · ${doc.category}`}
            onClose={onClose}
            width="sm:max-w-[760px]"
            footer={
                <div className="flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={toggleBookmark}
                        aria-pressed={doc.bookmarked}
                        className={cn(
                            'btn btn-ghost',
                            doc.bookmarked &&
                                '!border-cyan/40 !bg-cyan/10 !text-cyan',
                        )}
                    >
                        <Bookmark
                            size={15}
                            fill={doc.bookmarked ? 'currentColor' : 'none'}
                        />
                        {doc.bookmarked ? 'Saved' : 'Save document'}
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={onClose}
                    >
                        Done reading
                    </button>
                </div>
            }
        >
            <article className="p-5 sm:p-7">
                <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={tone}>{doc.category}</Pill>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-dim">
                        <Clock size={11} />
                        {doc.readMinutes} min read
                    </span>
                    <span className="font-mono text-[10px] text-dim">
                        · Updated {doc.updated}
                    </span>
                </div>

                <h1 className="mt-5 max-w-2xl font-display text-[clamp(1.7rem,3.4vw,2.35rem)] leading-[1.08] font-semibold tracking-[-0.04em] text-white">
                    {doc.title}
                </h1>
                <p className="mt-4 max-w-2xl text-[14px] leading-relaxed text-mist">
                    {doc.excerpt}
                </p>

                <div className="mt-5 flex items-center gap-3 border-y border-white/[0.07] py-4">
                    {author && (
                        <AgentAvatar agent={author} size="md" showStatus />
                    )}
                    <div>
                        <div className="text-[12.5px] font-semibold text-white">
                            {author?.name}
                        </div>
                        <div className="text-[11px] text-dim">
                            {author?.role} · Knowledge owner for{' '}
                            {doc.category.toLowerCase()}
                        </div>
                    </div>
                    <span className="ml-auto font-mono text-[9px] tracking-[0.13em] text-dim uppercase">
                        Shared team memory
                    </span>
                </div>

                <div className="mt-7 space-y-7">
                    {doc.sections.map((section, index) => (
                        <section key={`${section.heading}-${index}`}>
                            <div className="flex items-baseline gap-3">
                                <span className="tabnum font-mono text-[10px] text-cyan">
                                    {String(index + 1).padStart(2, '0')}
                                </span>
                                <h2 className="font-display text-[19px] font-semibold tracking-[-0.025em] text-white">
                                    {section.heading}
                                </h2>
                            </div>
                            <p className="mt-2.5 pl-[27px] text-[13.5px] leading-[1.75] whitespace-pre-line text-[#c9d9f0]">
                                {section.body}
                            </p>
                        </section>
                    ))}
                </div>

                <div className="mt-8 rounded-2xl border border-electric/20 bg-electric/[0.06] px-4 py-3.5 text-[12px] leading-relaxed text-mist">
                    <span className="font-semibold text-white">
                        How agents use this:
                    </span>{' '}
                    every AI Employee references the Knowledge Hub before
                    drafting. Updates here change how the team works on the next
                    task.
                </div>
            </article>
        </Drawer>
    );
}

export function NewDocModal({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const { dispatch } = useWorkforce();
    const { toast } = useUI();
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('Playbook');
    const [summary, setSummary] = useState('');
    const [content, setContent] = useState('');

    useEffect(() => {
        if (!open) return;
        setTitle('');
        setCategory('Playbook');
        setSummary('');
        setContent('');
    }, [open]);

    function submit(event?: FormEvent) {
        event?.preventDefault();
        if (!title.trim()) {
            toast('Give the document a title first.', 'warning');
            return;
        }
        if (!content.trim()) {
            toast(
                'Add some content so the team has something to reference.',
                'warning',
            );
            return;
        }
        const sections = parseSections(content);
        dispatch({
            type: 'ADD_DOC',
            input: {
                title: title.trim(),
                excerpt: summary.trim() || sections[0].body.slice(0, 150),
                category,
                sections,
            },
        });
        toast(
            'Document added to the Knowledge Hub. The team can reference it immediately.',
            'success',
        );
        onClose();
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title="New document"
            description="Capture a playbook, decision, research note, or client context. Use “## Heading” on its own line to create sections."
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
                        disabled={!title.trim() || !content.trim()}
                    >
                        <FilePlus2 size={15} />
                        Add document
                    </button>
                </>
            }
        >
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                <div>
                    <label htmlFor="doc-title" className="field-label">
                        Title
                    </label>
                    <input
                        id="doc-title"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="e.g. School pilot handover checklist"
                        className="input"
                        autoFocus
                    />
                </div>
                <div>
                    <label htmlFor="doc-category" className="field-label">
                        Category
                    </label>
                    <select
                        id="doc-category"
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                        className="input"
                    >
                        {categories.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div>
                <label htmlFor="doc-summary" className="field-label">
                    Short summary{' '}
                    <span className="tracking-normal text-dim/70 normal-case">
                        (optional)
                    </span>
                </label>
                <input
                    id="doc-summary"
                    value={summary}
                    onChange={(event) => setSummary(event.target.value)}
                    placeholder="One sentence that helps the team find this document later."
                    className="input"
                />
            </div>

            <div>
                <label htmlFor="doc-content" className="field-label">
                    Content
                </label>
                <textarea
                    id="doc-content"
                    rows={8}
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    placeholder={
                        '## Overview\nWrite the main idea here…\n\n## How to use it\nAdd steps, rules, or examples…'
                    }
                    className="input resize-y font-sans leading-relaxed"
                />
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.022] px-3.5 py-3 text-[11.5px] leading-relaxed text-dim">
                <Check size={14} className="mt-0.5 shrink-0 text-cyan" />
                New documents are authored as Dian, the team’s knowledge
                curator. Reading time is calculated automatically.
            </div>
        </Modal>
    );
}

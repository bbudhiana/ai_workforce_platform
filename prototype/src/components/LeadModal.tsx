import { useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { formatRpJt } from '../logic';
import { useWorkforce } from '../store';
import type { AgentId } from '../types';
import { useUI } from '../ui-context';
import { Modal } from './ui';

const sources = [
    'Website',
    'Referral',
    'LinkedIn',
    'Webinar',
    'Outbound',
    'Event',
];

export function LeadModal({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const { state, dispatch } = useWorkforce();
    const { toast } = useUI();
    const owners = state.agents.filter(
        (agent) => agent.id === 'raka' || agent.id === 'maya',
    );
    const [company, setCompany] = useState('');
    const [contact, setContact] = useState('');
    const [value, setValue] = useState('');
    const [source, setSource] = useState('Website');
    const [ownerId, setOwnerId] = useState<AgentId>('raka');
    const [nextStep, setNextStep] = useState('Book discovery call');

    useEffect(() => {
        if (!open) return;
        setCompany('');
        setContact('');
        setValue('');
        setSource('Website');
        setOwnerId('raka');
        setNextStep('Book discovery call');
    }, [open]);

    function submit(event?: FormEvent) {
        event?.preventDefault();
        const cleanCompany = company.trim();
        const numericValue = Number(value);
        if (!cleanCompany) {
            toast('Add the company or school name first.', 'warning');
            return;
        }
        if (!Number.isFinite(numericValue) || numericValue <= 0) {
            toast(
                'Enter an estimated deal value in Rp juta (greater than 0).',
                'warning',
            );
            return;
        }
        const owner = owners.find((agent) => agent.id === ownerId);
        if (owner?.status === 'paused') {
            toast(
                `${owner.name} is paused. Pick an active owner or reactivate ${owner.name} first.`,
                'warning',
            );
            return;
        }
        dispatch({
            type: 'ADD_LEAD',
            input: {
                company: cleanCompany,
                contact: contact.trim(),
                value: Math.round(numericValue),
                source,
                ownerId,
                nextStep: nextStep.trim() || 'Book discovery call',
            },
        });
        toast(
            `${cleanCompany} added to New Lead · ${formatRpJt(Math.round(numericValue))}.`,
            'success',
        );
        onClose();
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Add a new lead"
            description="New leads start in the New Lead stage and are owned by Raka or Maya. The activity is logged for the team."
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
                        disabled={!company.trim() || !value.trim()}
                    >
                        <Plus size={15} />
                        Add lead
                    </button>
                </>
            }
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <label htmlFor="lead-company" className="field-label">
                        Company / institution
                    </label>
                    <input
                        id="lead-company"
                        value={company}
                        onChange={(event) => setCompany(event.target.value)}
                        placeholder="e.g. Yayasan Cahaya Bangsa"
                        className="input"
                        autoFocus
                    />
                </div>
                <div>
                    <label htmlFor="lead-contact" className="field-label">
                        Primary contact
                    </label>
                    <input
                        id="lead-contact"
                        value={contact}
                        onChange={(event) => setContact(event.target.value)}
                        placeholder="Name and role"
                        className="input"
                    />
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                <div>
                    <label htmlFor="lead-value" className="field-label">
                        Deal value · Rp jt
                    </label>
                    <input
                        id="lead-value"
                        type="number"
                        min={1}
                        step={1}
                        inputMode="numeric"
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        placeholder="75"
                        className="input"
                    />
                </div>
                <div>
                    <label htmlFor="lead-source" className="field-label">
                        Source
                    </label>
                    <select
                        id="lead-source"
                        value={source}
                        onChange={(event) => setSource(event.target.value)}
                        className="input"
                    >
                        {sources.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="lead-owner" className="field-label">
                        Owner
                    </label>
                    <select
                        id="lead-owner"
                        value={ownerId}
                        onChange={(event) =>
                            setOwnerId(event.target.value as AgentId)
                        }
                        className="input"
                    >
                        {owners.map((agent) => (
                            <option key={agent.id} value={agent.id}>
                                {agent.name} · {agent.role}
                                {agent.status === 'paused' ? ' (paused)' : ''}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div>
                <label htmlFor="lead-next-step" className="field-label">
                    Next step
                </label>
                <input
                    id="lead-next-step"
                    value={nextStep}
                    onChange={(event) => setNextStep(event.target.value)}
                    placeholder="Book discovery call"
                    className="input"
                />
            </div>

            <p className="rounded-xl border border-white/[0.07] bg-white/[0.022] px-3.5 py-3 text-[11.5px] leading-relaxed text-dim">
                Deal value is stored in millions of Rupiah (Rp jt) for the
                prototype. Pipeline value and weighted forecast update
                automatically.
            </p>
        </Modal>
    );
}
